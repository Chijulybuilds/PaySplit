import { z } from "zod";
import { nairaToKobo, percentToBps } from "./money";
import type { RuleItemInput } from "./split-engine";

/**
 * Shared by the rule builder (browser) and the save action (server), so the
 * live preview and the stored rule are always interpreted identically.
 *
 * `value` is what the user typed: a percentage ("10") for PERCENT items or a
 * naira amount ("100,000") for FIXED items. REMAINDER items ignore it.
 */
export const ruleItemFormSchema = z.object({
  label: z.string().trim().min(1, "Give this destination a name").max(40),
  destinationType: z.enum(["SAVINGS", "RECIPIENT"]),
  recipientId: z.string().optional(),
  mode: z.enum(["PERCENT", "FIXED", "REMAINDER"]),
  value: z.string().optional(),
});

export const ruleFormSchema = z.object({
  name: z.string().trim().min(1, "Name your rule").max(60),
  payDay: z.number().int().min(1).max(28),
  items: z.array(ruleItemFormSchema).min(1, "Add at least one destination").max(12),
});

export type RuleItemFormValues = z.infer<typeof ruleItemFormSchema>;
export type RuleFormValues = z.infer<typeof ruleFormSchema>;

export type ParsedRule =
  | { ok: true; items: RuleItemInput[] }
  | { ok: false; error: string };

/** Turn form values into engine input, validating every typed number. */
export function parseRuleItems(items: RuleItemFormValues[]): ParsedRule {
  const out: RuleItemInput[] = [];
  let remainders = 0;
  let percentBps = 0;

  for (const [index, item] of items.entries()) {
    const base = {
      id: `item-${index}`,
      label: item.label,
      destinationType: item.destinationType,
      recipientId: item.destinationType === "RECIPIENT" ? (item.recipientId ?? null) : null,
      mode: item.mode,
    } as const;

    if (item.destinationType === "RECIPIENT" && !item.recipientId) {
      return { ok: false, error: `"${item.label}": choose a recipient.` };
    }

    if (item.mode === "REMAINDER") {
      remainders++;
      out.push({ ...base });
      continue;
    }

    const raw = (item.value ?? "").replace(/[,\s₦%]/g, "");

    if (item.mode === "PERCENT") {
      if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
        return { ok: false, error: `"${item.label}": enter a percentage like 10 or 12.5.` };
      }
      const bps = percentToBps(Number(raw));
      if (bps <= 0 || bps > 10_000) {
        return { ok: false, error: `"${item.label}": percentage must be between 0 and 100.` };
      }
      percentBps += bps;
      out.push({ ...base, valueBps: bps });
    } else {
      const kobo = nairaToKobo(raw);
      if (kobo == null || kobo <= 0) {
        return { ok: false, error: `"${item.label}": enter an amount in naira, e.g. 100,000.` };
      }
      out.push({ ...base, amountKobo: kobo });
    }
  }

  if (remainders > 1) return { ok: false, error: "Only one destination can take the remainder." };
  if (percentBps > 10_000) {
    return { ok: false, error: "Your percentages add up to more than 100%." };
  }
  return { ok: true, items: out };
}
