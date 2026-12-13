"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { identitySchema, profileSchema, saveProfile, verifyIdentity, type VerifyOutcome } from "@/server/services/kyc.service";

export async function saveProfileAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await saveProfile(user.id, profileSchema.parse(input));
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function verifyIdentityAction(input: unknown): Promise<ActionResult<VerifyOutcome>> {
  try {
    const user = await requireUser();
    const outcome = await verifyIdentity(user.id, identitySchema.parse(input));
    revalidatePath("/", "layout");
    return ok(outcome);
  } catch (e) {
    return fail(e);
  }
}
