import type { IncomeSource } from "@prisma/client";
import { formatNaira } from "@/lib/money";
import { runCycleForIncome, type CycleOutcome } from "./cycle.service";
import { recordIncome } from "./income.service";
import { notify } from "./notification.service";

/**
 * Money arrived in a user's dedicated account. The HePaid webhook and the
 * "simulate a deposit" button BOTH come through here, so a test deposit
 * exercises exactly the code a real one does: credit once (unique reference),
 * tell the user, then run the split.
 */
export async function creditDedicatedAccount(input: {
  userId: string;
  /** Unique per real-world credit: the idempotency key. */
  providerRef: string;
  amountKobo: number;
  source: IncomeSource;
  senderName?: string;
}): Promise<{ duplicate: boolean; outcome: CycleOutcome | null }> {
  const sender = input.senderName ? ` from ${input.senderName}` : "";
  const { event, duplicate } = await recordIncome({
    userId: input.userId,
    amountKobo: input.amountKobo,
    source: input.source,
    providerRef: input.providerRef,
    note: input.source === "SIMULATED" ? `Test deposit${sender}` : `Salary received${sender}`,
    counterparty: input.senderName,
  });

  if (!duplicate) {
    await notify({
      userId: input.userId,
      type: "DEPOSIT_RECEIVED",
      title: "Money received",
      body: `${formatNaira(input.amountKobo)} landed in your dedicated account${sender}.`,
      href: "/transactions",
      dedupeKey: `deposit:${input.providerRef}`,
    });
  }
  // Always (re)try the split: a retried webhook must finish a half-done job.
  const outcome = await runCycleForIncome(event.id);
  return { duplicate, outcome };
}
