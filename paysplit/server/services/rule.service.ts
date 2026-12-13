import type { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { checkRuleBudget, parseRuleValue, type RuleFormValues } from "@/lib/rule-form";
import { db } from "@/server/db/prisma";

/** Every user has one container plan; each "rule" in the UI is an item inside it. */
async function ensurePlan(userId: string) {
  const existing = await db.splitRule.findFirst({ where: { userId, active: true }, orderBy: { createdAt: "asc" } });
  if (existing) return existing;
  return db.splitRule.create({ data: { userId, name: "Salary plan" } });
}

async function assertOwnership(userId: string, values: RuleFormValues) {
  if (values.destinationType === "SAVINGS") {
    const wallet = await db.wallet.findFirst({ where: { id: values.walletId, userId } });
    if (!wallet) throw new AppError("That wallet doesn't exist.", "FORBIDDEN", 403);
  } else {
    const recipient = await db.recipient.findFirst({ where: { id: values.recipientId, userId } });
    if (!recipient) throw new AppError("That beneficiary doesn't exist.", "FORBIDDEN", 403);
  }
}

function toData(values: RuleFormValues): Omit<Prisma.SplitRuleItemUncheckedCreateInput, "ruleId" | "position"> {
  const parsed = parseRuleValue(values.mode, values.value);
  if (!parsed.ok) throw new AppError(parsed.error, "INVALID_RULE");
  return {
    label: values.name,
    destinationType: values.destinationType,
    walletId: values.destinationType === "SAVINGS" ? values.walletId : null,
    recipientId: values.destinationType === "RECIPIENT" ? values.recipientId : null,
    mode: parsed.mode,
    valueBps: parsed.mode === "PERCENT" ? parsed.valueBps : null,
    amountKobo: parsed.mode === "FIXED" ? parsed.amountKobo : null,
    priority: values.priority,
  };
}

/** Would the active rules still fit the salary if `next` replaced `replaceId`? */
async function assertFitsBudget(
  userId: string,
  ruleId: string,
  next: { mode: string; valueBps: number | null; amountKobo: number | null } | null,
  replaceId?: string,
) {
  const [others, user] = await Promise.all([
    db.splitRuleItem.findMany({ where: { ruleId, active: true, ...(replaceId ? { id: { not: replaceId } } : {}) } }),
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { salaryAmountKobo: true } }),
  ]);
  const all = [...others, ...(next ? [next] : [])].map((i) => ({
    mode: i.mode as "PERCENT" | "FIXED" | "REMAINDER",
    valueBps: i.valueBps,
    amountKobo: i.amountKobo,
  }));
  const check = checkRuleBudget(all, user.salaryAmountKobo);
  if (!check.ok) throw new AppError(check.error, "OVER_ALLOCATED");
}

export async function createRule(userId: string, values: RuleFormValues) {
  await assertOwnership(userId, values);
  const plan = await ensurePlan(userId);
  const data = toData(values);
  await assertFitsBudget(userId, plan.id, data as never);
  const position = await db.splitRuleItem.count({ where: { ruleId: plan.id } });
  return db.splitRuleItem.create({ data: { ...data, ruleId: plan.id, position } });
}

async function ownedItem(userId: string, itemId: string) {
  const item = await db.splitRuleItem.findFirst({ where: { id: itemId, rule: { userId } } });
  if (!item) throw new AppError("Rule not found.", "NOT_FOUND", 404);
  return item;
}

export async function updateRule(userId: string, itemId: string, values: RuleFormValues) {
  const item = await ownedItem(userId, itemId);
  await assertOwnership(userId, values);
  const data = toData(values);
  if (item.active) await assertFitsBudget(userId, item.ruleId, data as never, item.id);
  return db.splitRuleItem.update({ where: { id: item.id }, data });
}

export async function setRuleActive(userId: string, itemId: string, active: boolean) {
  const item = await ownedItem(userId, itemId);
  if (active && !item.active) await assertFitsBudget(userId, item.ruleId, item as never, item.id);
  return db.splitRuleItem.update({ where: { id: item.id }, data: { active } });
}

export async function deleteRule(userId: string, itemId: string) {
  const item = await ownedItem(userId, itemId);
  await db.splitRuleItem.delete({ where: { id: item.id } });
}
