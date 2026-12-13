"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { ruleFormSchema } from "@/lib/rule-form";
import { idSchema } from "@/lib/schemas";
import { requireUser } from "@/server/auth/session";
import { createRule, deleteRule, setRuleActive, updateRule } from "@/server/services/rule.service";

function refresh() {
  for (const p of ["/rules", "/dashboard"]) revalidatePath(p);
}

export async function createRuleAction(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await createRule(user.id, ruleFormSchema.parse(input));
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function updateRuleAction(id: string, input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await updateRule(user.id, idSchema.parse(id), ruleFormSchema.parse(input));
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function setRuleActiveAction(id: string, active: boolean): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await setRuleActive(user.id, idSchema.parse(id), z.boolean().parse(active));
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function deleteRuleAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await deleteRule(user.id, idSchema.parse(id));
    refresh();
    return ok();
  } catch (e) {
    return fail(e);
  }
}
