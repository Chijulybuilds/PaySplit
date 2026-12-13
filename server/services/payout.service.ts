import { db } from "@/server/db/prisma";
import { AppError } from "@/lib/errors";
import { formatNaira } from "@/lib/money";
import { getProvider, type TransferResult } from "@/server/providers";
import { postEntry } from "./ledger.service";
import { notify } from "./notification.service";

export const MAX_TRANSFER_ATTEMPTS = 3;

/** Recompute a cycle's status from its transfers. */
export async function refreshCycleStatus(cycleId: string) {
  const transfers = await db.transfer.findMany({
    where: { cycleId },
    select: { status: true },
  });
  const open = transfers.filter((t) => t.status === "PENDING" || t.status === "FAILED");
  const succeeded = transfers.filter((t) => t.status === "SUCCESS").length;

  const status =
    open.length === 0
      ? "COMPLETED"
      : succeeded === 0 && open.every((t) => t.status === "FAILED")
        ? "FAILED"
        : "PARTIAL";

  await db.cycle.update({ where: { id: cycleId }, data: { status } });

  if (status === "COMPLETED") {
    const cycle = await db.cycle.findUnique({
      where: { id: cycleId },
      select: { userId: true, incomeKobo: true, unallocatedKobo: true, _count: { select: { transfers: true } } },
    });
    if (cycle) {
      await notify({
        userId: cycle.userId,
        type: "SPLIT_COMPLETED",
        title: "Your salary split is complete",
        body: `${formatNaira(cycle.incomeKobo)} was split. ${cycle._count.transfers} transfer${cycle._count.transfers === 1 ? "" : "s"} sent, ${formatNaira(cycle.unallocatedKobo)} left in your main balance.`,
        href: `/transactions`,
        dedupeKey: `split:${cycleId}`,
      });
    }
  }
}

async function notifyTransferFailed(transfer: {
  id: string;
  userId: string;
  amountKobo: number;
  recipientLabel: string;
  attempts: number;
  failureReason: string | null;
}) {
  await notify({
    userId: transfer.userId,
    type: "TRANSFER_FAILED",
    title: "A transfer failed",
    body: `${formatNaira(transfer.amountKobo)} to ${transfer.recipientLabel} didn't go through${transfer.failureReason ? `: ${transfer.failureReason}` : ""}. We'll retry it, and you can retry or refund it from your transactions.`,
    href: "/transactions",
    dedupeKey: `transfer-failed:${transfer.id}:${transfer.attempts}`,
  });
}

/** Apply a provider result to a transfer. Idempotent and safe to replay. */
export async function applyTransferResult(transferId: string, result: TransferResult) {
  const transfer = await db.transfer.findUnique({ where: { id: transferId } });
  if (!transfer || transfer.status === "SUCCESS" || transfer.status === "REVERSED") return;

  const data =
    result.status === "success"
      ? { status: "SUCCESS" as const, failureReason: null }
      : result.status === "pending"
        ? { status: "PENDING" as const, failureReason: null }
        : {
            status: "FAILED" as const,
            failureReason:
              result.reason ??
              (result.status === "reversed"
                ? `${getProvider().label} reversed this transfer.`
                : "Transfer failed."),
          };

  const updated = await db.transfer.update({
    where: { id: transferId },
    data: { ...data, providerTransferCode: result.transferCode ?? transfer.providerTransferCode },
  });
  await refreshCycleStatus(transfer.cycleId);
  if (updated.status === "FAILED") await notifyTransferFailed(updated);
}

async function markFailed(transferId: string, reason: string) {
  const transfer = await db.transfer.update({
    where: { id: transferId },
    data: { status: "FAILED", failureReason: reason.slice(0, 300) },
  });
  await refreshCycleStatus(transfer.cycleId);
  await notifyTransferFailed(transfer);
}

/**
 * Send one transfer through the active payment provider.
 *
 * Never pays twice, by design:
 *  - every attempt gets its own provider reference (`<reference>_a<n>`), saved
 *    BEFORE the request leaves, and used as the provider's idempotency key;
 *  - before a new attempt is made, the previous attempt is looked up. If it is
 *    still alive (pending or succeeded) we adopt its result instead of resending;
 *  - if that lookup itself fails we stop and leave the transfer FAILED rather
 *    than guess.
 * One failing transfer never affects its siblings, and an optimistic claim on
 * `updatedAt` means two workers (webhook + cron, say) can't send the same one.
 */
export async function executeTransfer(transferId: string): Promise<void> {
  const provider = getProvider();
  const transfer = await db.transfer.findUnique({
    where: { id: transferId },
    include: { recipient: true },
  });
  if (!transfer || transfer.status === "SUCCESS" || transfer.status === "REVERSED") return;

  const claim = await db.transfer.updateMany({
    where: { id: transferId, updatedAt: transfer.updatedAt, status: { in: ["PENDING", "FAILED"] } },
    data: { attempts: { increment: 1 } },
  });
  if (claim.count === 0) return; // someone else is handling it

  if (!transfer.recipient) {
    await markFailed(transferId, "The recipient was deleted before this transfer could be sent.");
    return;
  }

  try {
    // 1. Is a previous attempt still alive at the provider?
    if (transfer.providerRef) {
      const previous = await provider.lookupTransfer(transfer.providerRef);
      if (previous && (previous.status === "success" || previous.status === "pending")) {
        await applyTransferResult(transferId, previous);
        return;
      }
    }

    // 2. Providers that need a saved recipient (Paystack) get one once.
    let recipientCode = transfer.recipient.providerRecipientCode;
    if (!recipientCode && provider.prepareRecipient) {
      recipientCode = await provider.prepareRecipient({
        name: transfer.recipient.accountName,
        accountNumber: transfer.recipient.accountNumber,
        bankCode: transfer.recipient.bankCode,
      });
      await db.recipient.update({
        where: { id: transfer.recipient.id },
        data: { providerRecipientCode: recipientCode },
      });
    }

    // 3. Fresh reference for this attempt, saved before sending.
    const providerRef = `${transfer.reference}_a${transfer.attempts + 1}`;
    await db.transfer.update({ where: { id: transferId }, data: { providerRef } });

    const result = await provider.initiateTransfer({
      amountKobo: transfer.amountKobo,
      providerRef,
      narration: `PaySplit: ${transfer.recipientLabel}`.slice(0, 100),
      target: {
        bankCode: transfer.recipient.bankCode,
        bankName: transfer.recipient.bankName,
        accountNumber: transfer.recipient.accountNumber,
        accountName: transfer.recipient.accountName,
        providerRecipientCode: recipientCode,
      },
    });
    await applyTransferResult(transferId, result);
  } catch (e) {
    // Outcome unknown. The attempt's reference is saved, so the next retry (or
    // the sweep) checks what really happened before anything is sent again.
    await markFailed(
      transferId,
      e instanceof Error ? e.message : "We couldn't confirm this transfer with the payment provider.",
    );
  }
}

/** Manual retry from the UI. */
export async function retryTransfer(userId: string, transferId: string) {
  const transfer = await db.transfer.findFirst({ where: { id: transferId, userId } });
  if (!transfer) throw new AppError("Transfer not found.", "NOT_FOUND", 404);
  if (transfer.status !== "FAILED") {
    throw new AppError("Only failed transfers can be retried.", "NOT_RETRYABLE");
  }
  await executeTransfer(transferId);
}

/**
 * Give up on a failed transfer and return the reserved money to the wallet.
 * Guarded so it can only ever run once per transfer.
 */
export async function reverseTransfer(userId: string, transferId: string) {
  const reversed = await db.$transaction(async (tx) => {
    const claim = await tx.transfer.updateMany({
      where: { id: transferId, userId, status: "FAILED" },
      data: { status: "REVERSED" },
    });
    if (claim.count === 0) return null;

    const transfer = await tx.transfer.findUniqueOrThrow({ where: { id: transferId } });
    await postEntry(tx, {
      userId,
      account: "WALLET",
      direction: "CREDIT",
      amountKobo: transfer.amountKobo,
      kind: "TRANSFER_REVERSAL",
      description: `Refund: transfer to ${transfer.recipientLabel} failed`,
      cycleId: transfer.cycleId,
      transferId,
    });
    return transfer;
  });

  if (!reversed) throw new AppError("This transfer can no longer be refunded.", "NOT_REVERSIBLE");
  await refreshCycleStatus(reversed.cycleId);
}
