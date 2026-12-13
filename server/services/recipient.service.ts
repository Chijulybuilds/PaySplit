import { AppError } from "@/lib/errors";
import type { RecipientInput } from "@/lib/schemas";
import { db } from "@/server/db/prisma";
import { isUniqueViolation } from "./income.service";
import { getProvider } from "@/server/providers";

export async function addRecipient(userId: string, input: RecipientInput) {
  const provider = getProvider();
  const banks = await provider.listBanks();
  const bank = banks.find((b) => b.code === input.bankCode);
  if (!bank) throw new AppError("Unknown bank.", "UNKNOWN_BANK");

  const resolved = await provider.resolveAccount(input.accountNumber, input.bankCode);
  const recipientCode = provider.prepareRecipient
    ? await provider.prepareRecipient({
        name: resolved.accountName,
        accountNumber: input.accountNumber,
        bankCode: input.bankCode,
      })
    : null;

  try {
    return await db.recipient.create({
      data: {
        userId,
        label: input.label,
        bankCode: input.bankCode,
        bankName: bank.name,
        accountNumber: input.accountNumber,
        accountName: resolved.accountName,
        providerRecipientCode: recipientCode,
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new AppError("You already added this account.", "DUPLICATE_RECIPIENT");
    }
    throw e;
  }
}

export async function deleteRecipient(userId: string, recipientId: string) {
  const recipient = await db.recipient.findFirst({ where: { id: recipientId, userId } });
  if (!recipient) throw new AppError("Recipient not found.", "NOT_FOUND", 404);

  const inUse = await db.splitRuleItem.count({ where: { recipientId, rule: { userId } } });
  if (inUse > 0) {
    throw new AppError("This recipient is used in your rule. Remove it from the rule first.", "RECIPIENT_IN_USE");
  }
  await db.recipient.delete({ where: { id: recipientId } });
}
