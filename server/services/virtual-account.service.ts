import { AppError } from "@/lib/errors";
import { db } from "@/server/db/prisma";
import { getProvider, type IdentityType } from "@/server/providers";

export interface OpenAccountInput {
  type: IdentityType;
  /** 11-digit BVN or NIN. Passed to the provider and NEVER stored by PaySplit. */
  number: string;
}

/**
 * Open the user's dedicated collection account. Idempotent: calling it again
 * returns the existing account.
 *
 * The reference is saved on the user BEFORE the provider is called, so a
 * `virtual_account.credited` webhook that arrives quickly can already find them.
 */
export async function openDedicatedAccount(userId: string, identity: OpenAccountInput) {
  const provider = getProvider();
  if (!provider.virtualAccounts) {
    throw new AppError(
      `${provider.label} doesn't offer dedicated accounts. Switch PAYMENT_PROVIDER to hepaid.`,
      "VIRTUAL_ACCOUNTS_UNAVAILABLE",
    );
  }

  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.virtualAccountNumber) return user;

  const reference = user.virtualAccountRef ?? `psva_${user.id}`;
  if (!user.virtualAccountRef) {
    await db.user.update({ where: { id: user.id }, data: { virtualAccountRef: reference } });
  }

  const account = await provider.virtualAccounts.create({
    reference,
    email: user.email,
    name: user.name,
    identity,
  });

  if (!account.accountNumber) {
    throw new AppError(
      "Your account is being set up. Refresh in a moment.",
      "VIRTUAL_ACCOUNT_PENDING",
    );
  }

  return db.user.update({
    where: { id: user.id },
    data: {
      virtualAccountNumber: account.accountNumber,
      virtualAccountBank: account.bankName,
      virtualAccountName: account.accountName,
    },
  });
}
