"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { serverEnv } from "@/lib/env";
import { AppError, fail, ok, type ActionResult } from "@/lib/errors";
import { amountNairaSchema, idSchema } from "@/lib/schemas";
import { requireUser } from "@/server/auth/session";
import { initializeCheckout } from "@/server/providers/paystack";
import { runCycleForIncome, type CycleOutcome } from "@/server/services/cycle.service";
import { recordIncome } from "@/server/services/income.service";
import { retryTransfer, reverseTransfer } from "@/server/services/payout.service";
import { sweep } from "@/server/services/sweep.service";

function revalidateApp() {
  for (const path of ["/dashboard", "/transactions", "/simulate"]) revalidatePath(path);
}

function describeOutcome(outcome: CycleOutcome): string {
  switch (outcome.status) {
    case "RAN":
      return "Salary received and split.";
    case "ALREADY_RAN":
      return "This payment was already split.";
    case "NO_RULE":
      return "Salary received. Create a rule and run the cycle to split it.";
    case "INVALID_RULE":
      return `Salary received, but your rule can't run: ${outcome.message}`;
  }
}

/** Demo helper: pretend a salary just landed. Goes through the exact same pipeline as a real one. */
export async function simulateSalaryAction(
  amountNaira: string,
): Promise<ActionResult<{ message: string }>> {
  try {
    const user = await requireUser();
    const amountKobo = amountNairaSchema.parse(amountNaira);

    const { event } = await recordIncome({
      userId: user.id,
      amountKobo,
      source: "SIMULATED",
      providerRef: `sim_${randomUUID()}`,
      note: "Simulated salary",
    });
    const outcome = await runCycleForIncome(event.id);

    revalidateApp();
    return ok({ message: describeOutcome(outcome) });
  } catch (e) {
    return fail(e);
  }
}

/** Real money-in path (Paystack test checkout). Returns the URL to send the browser to. */
export async function startCheckoutAction(
  amountNaira: string,
): Promise<ActionResult<{ url: string }>> {
  try {
    const user = await requireUser();
    const amountKobo = amountNairaSchema.parse(amountNaira);

    const session = await initializeCheckout({
      email: user.email,
      amountKobo,
      reference: `pay_${randomUUID().replaceAll("-", "")}`,
      callbackUrl: `${serverEnv().NEXT_PUBLIC_APP_URL}/api/paystack/callback`,
      userId: user.id,
    });
    return ok({ url: session.authorizationUrl });
  } catch (e) {
    return fail(e);
  }
}

/** "Run cycle now": split any waiting income, re-sync and retry transfers. */
export async function runCycleNowAction(): Promise<ActionResult<{ message: string }>> {
  try {
    const user = await requireUser();
    const s = await sweep(user.id);
    revalidateApp();
    const parts = [
      s.cyclesRun && `${s.cyclesRun} cycle${s.cyclesRun > 1 ? "s" : ""} run`,
      s.transfersRetried && `${s.transfersRetried} transfer${s.transfersRetried > 1 ? "s" : ""} retried`,
      s.transfersSynced && `${s.transfersSynced} synced`,
      s.transfersRefunded && `${s.transfersRefunded} refunded`,
    ].filter(Boolean);
    return ok({ message: parts.length ? parts.join(", ") + "." : "Nothing to do — you're all caught up." });
  } catch (e) {
    return fail(e);
  }
}

export async function retryTransferAction(transferId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await retryTransfer(user.id, idSchema.parse(transferId));
    revalidateApp();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function refundTransferAction(transferId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await reverseTransfer(user.id, idSchema.parse(transferId));
    revalidateApp();
    return ok();
  } catch (e) {
    if (e instanceof AppError) return fail(e);
    return fail(e);
  }
}
