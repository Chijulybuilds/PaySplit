"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { ruleFormSchema } from "@/lib/rule-form";
import { requireUser } from "@/server/auth/session";
import { saveRule } from "@/server/services/rule.service";

export async function saveRuleAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await saveRule(user.id, ruleFormSchema.parse(input));
    revalidatePath("/rules");
    revalidatePath("/dashboard");
    return ok();
  } catch (e) {
    return fail(e);
  }
}
