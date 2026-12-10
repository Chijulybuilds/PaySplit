import { AppError } from "@/lib/errors";
import { parseRuleItems, type RuleFormValues } from "@/lib/rule-form";
import { db } from "@/server/db/prisma";

/**
 * Save the user's split rule (one active rule per user for now).
 * Replaces the destinations atomically. Cycles that already ran keep their own
 * snapshot, so editing a rule never rewrites history.
 */
export async function saveRule(userId: string, values: RuleFormValues) {
  const parsed = parseRuleItems(values.items);
  if (!parsed.ok) throw new AppError(parsed.error, "INVALID_RULE");

  const recipientIds = [
    ...new Set(values.items.map((i) => i.recipientId).filter((id): id is string => Boolean(id))),
  ];
  if (recipientIds.length > 0) {
    const owned = await db.recipient.count({ where: { userId, id: { in: recipientIds } } });
    if (owned !== recipientIds.length) {
      throw new AppError("One of the recipients does not belong to you.", "FORBIDDEN", 403);
    }
  }

  return db.$transaction(async (tx) => {
    const existing = await tx.splitRule.findFirst({
      where: { userId, active: true },
      orderBy: { updatedAt: "desc" },
    });

    const rule = existing
      ? await tx.splitRule.update({
          where: { id: existing.id },
          data: { name: values.name, payDay: values.payDay },
        })
      : await tx.splitRule.create({
          data: { userId, name: values.name, payDay: values.payDay },
        });

    await tx.splitRuleItem.deleteMany({ where: { ruleId: rule.id } });
    await tx.splitRuleItem.createMany({
      data: parsed.items.map((item, index) => ({
        ruleId: rule.id,
        position: index,
        label: item.label,
        destinationType: item.destinationType,
        recipientId: item.recipientId ?? null,
        mode: item.mode,
        valueBps: item.valueBps ?? null,
        amountKobo: item.amountKobo ?? null,
      })),
    });
    return rule;
  });
}
