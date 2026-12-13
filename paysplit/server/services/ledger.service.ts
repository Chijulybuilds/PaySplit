import { randomBytes } from "node:crypto";
import type { LedgerAccount, LedgerDirection, LedgerKind } from "@prisma/client";
import { AppError } from "@/lib/errors";
import type { Tx } from "@/server/db/prisma";

export interface PostEntryInput {
  userId: string;
  account: LedgerAccount;
  direction: LedgerDirection;
  amountKobo: number;
  kind: LedgerKind;
  description: string;
  cycleId?: string;
  transferId?: string;
  /** Required for SAVINGS entries: which wallet's balance moves. */
  walletId?: string;
  /** Who it came from / went to, shown in the history. */
  counterparty?: string;
  category?: string;
}

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

/** Human-readable unique reference, e.g. PS-20261213-K3F9QZ. */
export function newLedgerReference(now = new Date()): string {
  const day = now.toISOString().slice(0, 10).replaceAll("-", "");
  const bytes = randomBytes(6);
  let suffix = "";
  for (const b of bytes) suffix += REF_ALPHABET[b % REF_ALPHABET.length];
  return `PS-${day}-${suffix}`;
}

/**
 * The only way money moves inside PaySplit.
 *
 * Inside the caller's transaction it (1) atomically adjusts the main wallet
 * balance, or a savings wallet's balance (and the user's savings total) and
 * (2) appends an immutable ledger row recording the balance afterwards.
 * If a debit would take a balance negative the whole transaction rolls back.
 */
export async function postEntry(tx: Tx, input: PostEntryInput) {
  if (!Number.isSafeInteger(input.amountKobo) || input.amountKobo <= 0) {
    throw new AppError("Ledger amounts must be positive whole kobo.", "LEDGER_INVALID_AMOUNT", 500);
  }

  const delta = input.direction === "CREDIT" ? input.amountKobo : -input.amountKobo;
  let balanceAfterKobo: number;

  if (input.account === "WALLET") {
    const user = await tx.user.update({
      where: { id: input.userId },
      data: { walletKobo: { increment: delta } },
      select: { walletKobo: true },
    });
    balanceAfterKobo = user.walletKobo;
  } else {
    if (!input.walletId) {
      throw new AppError("A savings movement needs a wallet.", "LEDGER_WALLET_REQUIRED", 500);
    }
    // updateMany with the user id makes sure nobody can touch another user's wallet.
    const moved = await tx.wallet.updateMany({
      where: { id: input.walletId, userId: input.userId },
      data: { balanceKobo: { increment: delta } },
    });
    if (moved.count === 0) throw new AppError("Wallet not found.", "NOT_FOUND", 404);
    const wallet = await tx.wallet.findUniqueOrThrow({
      where: { id: input.walletId },
      select: { balanceKobo: true },
    });
    balanceAfterKobo = wallet.balanceKobo;
    await tx.user.update({
      where: { id: input.userId },
      data: { savingsKobo: { increment: delta } },
    });
  }

  if (balanceAfterKobo < 0) {
    throw new AppError("Insufficient balance for this movement.", "INSUFFICIENT_FUNDS", 409);
  }

  return tx.ledgerEntry.create({
    data: {
      reference: newLedgerReference(),
      userId: input.userId,
      account: input.account,
      direction: input.direction,
      amountKobo: input.amountKobo,
      balanceAfterKobo,
      kind: input.kind,
      description: input.description,
      cycleId: input.cycleId,
      transferId: input.transferId,
      walletId: input.walletId,
      counterparty: input.counterparty,
      category: input.category,
    },
  });
}
