import { AppError } from "@/lib/errors";
import { db } from "@/server/db/prisma";
import { isUniqueViolation } from "./income.service";
import { postEntry } from "./ledger.service";

export interface WalletInput {
  name: string;
  category: string;
  goalKobo: number | null;
}

export async function createWallet(userId: string, input: WalletInput) {
  try {
    return await db.wallet.create({ data: { userId, ...input } });
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("You already have a wallet with that name.", "DUPLICATE_WALLET");
    throw e;
  }
}

async function ownedWallet(userId: string, walletId: string) {
  const wallet = await db.wallet.findFirst({ where: { id: walletId, userId } });
  if (!wallet) throw new AppError("Wallet not found.", "NOT_FOUND", 404);
  return wallet;
}

export async function updateWallet(userId: string, walletId: string, input: WalletInput) {
  await ownedWallet(userId, walletId);
  try {
    return await db.wallet.update({ where: { id: walletId }, data: input });
  } catch (e) {
    if (isUniqueViolation(e)) throw new AppError("You already have a wallet with that name.", "DUPLICATE_WALLET");
    throw e;
  }
}

/** A wallet can only be removed when it's empty and no rule pays into it. */
export async function deleteWallet(userId: string, walletId: string) {
  const wallet = await ownedWallet(userId, walletId);
  if (wallet.balanceKobo > 0) {
    throw new AppError("Move the money out of this wallet before deleting it.", "WALLET_NOT_EMPTY");
  }
  const inUse = await db.splitRuleItem.count({ where: { walletId, rule: { userId } } });
  if (inUse > 0) throw new AppError("A split rule still pays into this wallet. Remove the rule first.", "WALLET_IN_USE");
  await db.wallet.delete({ where: { id: walletId } });
}

/**
 * Move money between the main balance and a savings wallet, in one transaction.
 * `to_main` returns wallet money to the main balance; `from_main` tops a wallet up.
 */
export async function moveMoney(
  userId: string,
  walletId: string,
  amountKobo: number,
  direction: "to_main" | "from_main",
) {
  const wallet = await ownedWallet(userId, walletId);
  await db.$transaction(async (tx) => {
    const toMain = direction === "to_main";
    await postEntry(tx, {
      userId,
      account: "SAVINGS",
      walletId,
      direction: toMain ? "DEBIT" : "CREDIT",
      amountKobo,
      kind: "WALLET_MOVE",
      description: toMain ? `Moved back to main balance from ${wallet.name}` : `Added to ${wallet.name}`,
      counterparty: toMain ? "Main balance" : "Main balance",
      category: wallet.category,
    });
    await postEntry(tx, {
      userId,
      account: "WALLET",
      direction: toMain ? "CREDIT" : "DEBIT",
      amountKobo,
      kind: "WALLET_MOVE",
      description: toMain ? `Moved back from ${wallet.name}` : `Moved to ${wallet.name}`,
      counterparty: wallet.name,
      category: wallet.category,
      walletId: undefined,
    });
  });
}
