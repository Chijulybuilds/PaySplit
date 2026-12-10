"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { idSchema, lookupSchema, recipientSchema } from "@/lib/schemas";
import { requireUser } from "@/server/auth/session";
import { listBanks, resolveAccount } from "@/server/providers/paystack";
import { addRecipient, deleteRecipient } from "@/server/services/recipient.service";

export async function getBanksAction() {
  await requireUser();
  return listBanks();
}

export async function lookupAccountAction(
  input: unknown,
): Promise<ActionResult<{ accountName: string }>> {
  try {
    await requireUser();
    const { bankCode, accountNumber } = lookupSchema.parse(input);
    const resolved = await resolveAccount(accountNumber, bankCode);
    return ok({ accountName: resolved.accountName });
  } catch (e) {
    return fail(e);
  }
}

export async function addRecipientAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await addRecipient(user.id, recipientSchema.parse(input));
    revalidatePath("/recipients");
    revalidatePath("/rules");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRecipientAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await deleteRecipient(user.id, idSchema.parse(id));
    revalidatePath("/recipients");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
