"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { openDedicatedAccount } from "@/server/services/virtual-account.service";

const identitySchema = z.object({
  type: z.enum(["Bvn", "Nin"]),
  number: z.string().regex(/^\d{11}$/, "Enter the 11-digit number."),
});

export async function openDedicatedAccountAction(
  input: unknown,
): Promise<ActionResult<{ accountNumber: string; bankName: string | null }>> {
  try {
    const user = await requireUser();
    const identity = identitySchema.parse(input);
    const updated = await openDedicatedAccount(user.id, identity);
    revalidatePath("/dashboard");
    return ok({
      accountNumber: updated.virtualAccountNumber ?? "",
      bankName: updated.virtualAccountBank,
    });
  } catch (e) {
    return fail(e);
  }
}
