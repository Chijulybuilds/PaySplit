import type { Prisma } from "@prisma/client";
import { computeSplit, SplitError, type RuleItemInput } from "@/lib/split-engine";
import { db } from "@/server/db/prisma";
import { isUniqueViolation } from "./income.service";
import { isVerified } from "./kyc-status";
import { postEntry } from "./ledger.service";
import { executeTransfer, refreshCycleStatus } from "./payout.service";

export type CycleOutcome =
  | { status: "RAN"; cycleId: string }
  | { status: "ALREADY_RAN"; cycleId: string }
  | { status: "NO_RULE" }
  | { status: "KYC_REQUIRED" }
  | { status: "INVALID_RULE"; message: string };

/** Load the user's active rule in engine-ready form. */
export async function loadActiveRule(userId: string) {
  const rule = await db.splitRule.findFirst({
    where: { userId, active: true },
    orderBy: { createdAt: "asc" },
    include: {
      // Paused rules are skipped. Lower priority number runs first.
      items: {
        where: { active: true },
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
        include: { recipient: true, wallet: true },
      },
    },
  });
  if (!rule || rule.items.length === 0) return null;

  const items: RuleItemInput[] = rule.items.map((i) => ({
    id: i.id,
    label: i.label,
    destinationType: i.destinationType,
    recipientId: i.recipientId,
    walletId: i.walletId,
    mode: i.mode,
    valueBps: i.valueBps,
    amountKobo: i.amountKobo,
  }));
  return { rule, items };
}

/**
 * Run one pay cycle: split a received income event according to the user's
 * active rule.
 *
 * Idempotent by construction — `Cycle.incomeEventId` is unique, so an income
 * event can be split at most once, no matter how many workers race.
 *
 *  1. Compute allocations with the pure split engine
 *  2. In ONE database transaction: create the cycle (with a snapshot of the
 *     rule), debit the wallet for every allocation, credit savings, and
 *     create a PENDING transfer per recipient
 *  3. Outside the transaction, send each transfer through the payment provider independently
 */
export async function runCycleForIncome(incomeEventId: string): Promise<CycleOutcome> {
  const event = await db.incomeEvent.findUnique({
    where: { id: incomeEventId },
    include: { cycle: { select: { id: true } } },
  });
  if (!event) throw new Error(`Income event ${incomeEventId} not found`);
  if (event.cycle) return { status: "ALREADY_RAN", cycleId: event.cycle.id };

  // Unverified users can set everything up but nothing is disbursed. The income
  // stays PENDING and is split automatically once they finish verification.
  if (!(await isVerified(event.userId))) return { status: "KYC_REQUIRED" };

  const loaded = await loadActiveRule(event.userId);
  if (!loaded) return { status: "NO_RULE" };

  let split;
  try {
    split = computeSplit(event.amountKobo, loaded.items);
  } catch (e) {
    if (e instanceof SplitError) return { status: "INVALID_RULE", message: e.message };
    throw e;
  }

  const recipientsById = new Map(loaded.rule.items.map((i) => [i.recipientId, i.recipient]));
  const walletsById = new Map(loaded.rule.items.map((i) => [i.walletId, i.wallet]));
  const savingsKobo = split.allocations
    .filter((a) => a.destinationType === "SAVINGS")
    .reduce((sum, a) => sum + a.amountKobo, 0);

  let cycleId: string;
  const transferIds: string[] = [];

  try {
    cycleId = await db.$transaction(async (tx) => {
      const cycle = await tx.cycle.create({
        data: {
          userId: event.userId,
          incomeEventId: event.id,
          incomeKobo: event.amountKobo,
          savingsKobo,
          unallocatedKobo: split.unallocatedKobo,
          status: "COMPLETED",
          ruleSnapshot: JSON.parse(
            JSON.stringify({
              ruleId: loaded.rule.id,
              ruleName: loaded.rule.name,
              items: loaded.items,
              allocations: split.allocations,
            }),
          ) as Prisma.InputJsonObject,
        },
      });

      let index = 0;
      for (const alloc of split.allocations) {
        if (alloc.destinationType === "SAVINGS") {
          const wallet = walletsById.get(alloc.walletId);
          if (!wallet) throw new Error(`Wallet missing for "${alloc.label}"`);
          await postEntry(tx, {
            userId: event.userId,
            account: "WALLET",
            direction: "DEBIT",
            amountKobo: alloc.amountKobo,
            kind: "SPLIT_SAVINGS",
            description: `Moved to ${wallet.name}: ${alloc.label}`,
            counterparty: wallet.name,
            category: wallet.category,
            cycleId: cycle.id,
          });
          await postEntry(tx, {
            userId: event.userId,
            account: "SAVINGS",
            walletId: wallet.id,
            direction: "CREDIT",
            amountKobo: alloc.amountKobo,
            kind: "SPLIT_SAVINGS",
            description: `Saved: ${alloc.label}`,
            counterparty: "Salary split",
            category: wallet.category,
            cycleId: cycle.id,
          });
          continue;
        }

        const recipient = recipientsById.get(alloc.recipientId);
        if (!recipient) throw new Error(`Recipient missing for "${alloc.label}"`);

        const transfer = await tx.transfer.create({
          data: {
            cycleId: cycle.id,
            userId: event.userId,
            recipientId: recipient.id,
            recipientLabel: alloc.label,
            recipientAccountName: recipient.accountName,
            amountKobo: alloc.amountKobo,
            status: "PENDING",
            reference: `ps_${cycle.id}_${index++}`,
          },
        });
        transferIds.push(transfer.id);

        await postEntry(tx, {
          userId: event.userId,
          account: "WALLET",
          direction: "DEBIT",
          amountKobo: alloc.amountKobo,
          kind: "SPLIT_TRANSFER",
          description: `Transfer to ${alloc.label} (${recipient.accountName})`,
          counterparty: alloc.label,
          category: "Transfer",
          cycleId: cycle.id,
          transferId: transfer.id,
        });
      }

      await tx.incomeEvent.update({ where: { id: event.id }, data: { status: "PROCESSED" } });
      return cycle.id;
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      const existing = await db.cycle.findUnique({ where: { incomeEventId: event.id } });
      if (existing) return { status: "ALREADY_RAN", cycleId: existing.id };
    }
    throw e;
  }

  // Each transfer is independent: one failing never blocks the others.
  await Promise.allSettled(transferIds.map((id) => executeTransfer(id)));
  await refreshCycleStatus(cycleId);

  return { status: "RAN", cycleId };
}

/** Split every income event that is still waiting (no rule at the time, etc). */
export async function runPendingCycles(userId?: string) {
  const pending = await db.incomeEvent.findMany({
    where: { status: "PENDING", ...(userId ? { userId } : {}) },
    orderBy: { receivedAt: "asc" },
    take: 50,
  });

  const outcomes: { incomeEventId: string; outcome: CycleOutcome }[] = [];
  for (const event of pending) {
    outcomes.push({ incomeEventId: event.id, outcome: await runCycleForIncome(event.id) });
  }
  return outcomes;
}
