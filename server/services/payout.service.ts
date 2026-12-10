import { db } from "@/server/db/prisma";
import { AppError } from "@/lib/errors";
import {
  createTransferRecipient,
  initiateTransfer,
  verifyTransfer,
  type TransferResult,
} from "@/server/providers/paystack";
import { postEntry } from "./ledger.service";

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
              (result.status === "reversed" ? "Paystack reversed this transfer." : "Transfer failed."),
          };

  await db.transfer.update({
    where: { id: transferId },
    data: { ...data, paystackTransferCode: result.transferCode ?? transfer.paystackTransferCode },
  });
  await refreshCycleStatus(transfer.cycleId);
}

async function markFailed(transferId: string, reason: string) {
  const transfer = await db.transfer.update({
    where: { id: transferId },
    data: { status: "FAILED", failureReason: reason.slice(0, 300) },
  });
  await refreshCycleStatus(transfer.cycleId);
}

/**
 * Send one transfer to Paystack.
 *
 * - Idempotent: the transfer's unique `reference` is sent to Paystack, and a
 *   transfer that already has a Paystack code is re-checked with `verify`
 *   instead of being sent a second time.
 * - Isolated: one failing transfer never affects its siblings.
 * - Concurrency-safe: an optimistic claim on `updatedAt` means two workers
 *   (webhook + cron, say) cannot both send the same transfer.
 */
export async function executeTransfer(transferId: string): Promise<void> {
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
    let recipientCode = transfer.recipient.paystackRecipientCode;
    if (!recipientCode) {
      recipientCode = await createTransferRecipient({
        name: transfer.recipient.accountName,
        accountNumber: transfer.recipient.accountNumber,
        bankCode: transfer.recipient.bankCode,
      });
      await db.recipient.update({
        where: { id: transfer.recipient.id },
        data: { paystackRecipientCode: recipientCode },
      });
    }

    const result = transfer.paystackTransferCode
      ? await verifyTransfer(transfer.reference)
      : await initiateTransfer({
          amountKobo: transfer.amountKobo,
          recipientCode,
          reference: transfer.reference,
          reason: `PaySplit: ${transfer.recipientLabel}`,
        });

    await applyTransferResult(transferId, result);
  } catch (e) {
    // The first attempt may have reached Paystack even though we never saw the
    // reply. Ask Paystack before declaring failure so we never double-send.
    try {
      const existing = await verifyTransfer(transfer.reference);
      if (existing.status === "success" || existing.status === "pending") {
        await applyTransferResult(transferId, existing);
        return;
      }
    } catch {
      // reference unknown to Paystack: the original error stands
    }
    await markFailed(transferId, e instanceof Error ? e.message : "Transfer failed.");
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
