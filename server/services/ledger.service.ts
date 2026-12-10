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
}

/**
 * The only way money moves inside PaySplit.
 *
 * Inside the caller's transaction it (1) atomically adjusts the user's wallet
 * or savings balance and (2) appends an immutable ledger row recording the
 * balance afterwards. If a debit would take an account negative the whole
 * transaction rolls back.
 */
export async function postEntry(tx: Tx, input: PostEntryInput) {
  if (!Number.isSafeInteger(input.amountKobo) || input.amountKobo <= 0) {
    throw new AppError("Ledger amounts must be positive whole kobo.", "LEDGER_INVALID_AMOUNT", 500);
  }

  const delta = input.direction === "CREDIT" ? input.amountKobo : -input.amountKobo;
  const user = await tx.user.update({
    where: { id: input.userId },
    data:
      input.account === "WALLET"
        ? { walletKobo: { increment: delta } }
        : { savingsKobo: { increment: delta } },
    select: { walletKobo: true, savingsKobo: true },
  });

  const balanceAfterKobo = input.account === "WALLET" ? user.walletKobo : user.savingsKobo;
  if (balanceAfterKobo < 0) {
    throw new AppError("Insufficient balance for this movement.", "INSUFFICIENT_FUNDS", 409);
  }

  return tx.ledgerEntry.create({
    data: {
      userId: input.userId,
      account: input.account,
      direction: input.direction,
      amountKobo: input.amountKobo,
      balanceAfterKobo,
      kind: input.kind,
      description: input.description,
      cycleId: input.cycleId,
      transferId: input.transferId,
    },
  });
}
