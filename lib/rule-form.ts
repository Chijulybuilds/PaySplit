import { z } from "zod";
import { nairaToKobo, percentToBps } from "./money";
import type { RuleItemInput } from "./split-engine";

/**
 * One split rule = one destination plus how much it gets. The same schema
 * validates the modal in the browser and the action on the server, so what the
 * user sees is exactly what is stored.
 *
 * `value` is what was typed: a percentage ("10") for PERCENT or a naira
 * amount ("100,000") for FIXED.
 */
export const ruleFormSchema = z
  .object({
    name: z.string().trim().min(1, "Give this rule a name").max(40, "Keep the name under 40 characters"),
    priority: z.coerce.number().int("Use a whole number").min(1, "Priority starts at 1").max(99),
    destinationType: z.enum(["SAVINGS", "RECIPIENT"]),
    walletId: z.string().optional(),
    recipientId: z.string().optional(),
    mode: z.enum(["PERCENT", "FIXED"]),
    value: z.string().trim().min(1, "Enter a value"),
  })
  .superRefine((v, ctx) => {
    if (v.destinationType === "SAVINGS" && !v.walletId) {
      ctx.addIssue({ code: "custom", path: ["walletId"], message: "Choose a wallet" });
    }
    if (v.destinationType === "RECIPIENT" && !v.recipientId) {
      ctx.addIssue({ code: "custom", path: ["recipientId"], message: "Choose a beneficiary" });
    }
  });

export type RuleFormValues = z.infer<typeof ruleFormSchema>;
export type RuleFormInput = z.input<typeof ruleFormSchema>;

export type ParsedValue =
  | { ok: true; mode: "PERCENT"; valueBps: number }
  | { ok: true; mode: "FIXED"; amountKobo: number }
  | { ok: false; error: string };

/** Turn the typed value into basis points or kobo, validating it. */
export function parseRuleValue(mode: "PERCENT" | "FIXED", value: string): ParsedValue {
  const raw = value.replace(/[,\s₦%]/g, "");
  if (mode === "PERCENT") {
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return { ok: false, error: "Enter a percentage like 10 or 12.5." };
    const bps = percentToBps(Number(raw));
    if (bps <= 0 || bps > 10_000) return { ok: false, error: "Percentage must be between 0 and 100." };
    return { ok: true, mode, valueBps: bps };
  }
  const kobo = nairaToKobo(raw);
  if (kobo == null || kobo <= 0) return { ok: false, error: "Enter an amount in naira, like 100,000." };
  return { ok: true, mode, amountKobo: kobo };
}

export interface BudgetItem {
  mode: "PERCENT" | "FIXED" | "REMAINDER";
  valueBps?: number | null;
  amountKobo?: number | null;
}

/**
 * Check that a set of ACTIVE rules fits the salary. Percentages can never pass
 * 100%; when the user has told us their monthly salary, percentages plus fixed
 * amounts can't pass it either.
 */
export function checkRuleBudget(
  items: BudgetItem[],
  baselineKobo: number | null,
): { ok: true; allocatedKobo: number | null } | { ok: false; error: string } {
  const bps = items.reduce((sum, i) => sum + (i.mode === "PERCENT" ? (i.valueBps ?? 0) : 0), 0);
  if (bps > 10_000) return { ok: false, error: "Your percentages add up to more than 100% of your salary." };

  if (baselineKobo == null) return { ok: true, allocatedKobo: null };

  const fixed = items.reduce((sum, i) => sum + (i.mode === "FIXED" ? (i.amountKobo ?? 0) : 0), 0);
  const percentKobo = Math.floor((baselineKobo * bps) / 10_000);
  const allocated = fixed + percentKobo;
  if (allocated > baselineKobo) {
    return { ok: false, error: "Your rules add up to more than your monthly salary." };
  }
  return { ok: true, allocatedKobo: allocated };
}

export type EngineItem = RuleItemInput;
