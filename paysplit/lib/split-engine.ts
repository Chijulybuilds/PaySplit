/**
 * The split engine. A pure function: income + rules in, allocations out.
 *
 * No database, no network, no clock — which is what makes it easy to test
 * exhaustively. It is shared by the server (to run a cycle) and the browser
 * (to preview a rule while the user is building it).
 *
 * Rules:
 *  - PERCENT items take floor(income × bps / 10_000)
 *  - FIXED items take an exact amount
 *  - the (optional, single) REMAINDER item takes whatever is left
 *  - if PERCENT + FIXED exceed the income the split is rejected outright
 *  - rounding dust with no REMAINDER item stays unallocated in the wallet
 */

import { applyBps } from "./money";

export type DestinationType = "SAVINGS" | "RECIPIENT";
export type RuleMode = "PERCENT" | "FIXED" | "REMAINDER";

export interface RuleItemInput {
  id: string;
  label: string;
  destinationType: DestinationType;
  recipientId?: string | null;
  /** The savings wallet a SAVINGS item pays into (validated by the cycle, not the engine). */
  walletId?: string | null;
  mode: RuleMode;
  /** basis points, required when mode = PERCENT */
  valueBps?: number | null;
  /** kobo, required when mode = FIXED */
  amountKobo?: number | null;
}

export interface Allocation {
  itemId: string;
  label: string;
  destinationType: DestinationType;
  recipientId: string | null;
  walletId: string | null;
  amountKobo: number;
}

export interface SplitResult {
  incomeKobo: number;
  allocations: Allocation[];
  allocatedKobo: number;
  unallocatedKobo: number;
}

export type SplitErrorCode =
  | "INVALID_INCOME"
  | "NO_ITEMS"
  | "INVALID_ITEM"
  | "MULTIPLE_REMAINDERS"
  | "MISSING_RECIPIENT"
  | "OVER_ALLOCATED";

export class SplitError extends Error {
  constructor(
    public readonly code: SplitErrorCode,
    message: string,
    public readonly overByKobo?: number,
  ) {
    super(message);
    this.name = "SplitError";
  }
}

export function computeSplit(incomeKobo: number, items: RuleItemInput[]): SplitResult {
  if (!Number.isSafeInteger(incomeKobo) || incomeKobo <= 0) {
    throw new SplitError("INVALID_INCOME", "Income must be a positive whole number of kobo.");
  }
  if (items.length === 0) {
    throw new SplitError("NO_ITEMS", "Add at least one destination to your rule.");
  }
  if (items.filter((i) => i.mode === "REMAINDER").length > 1) {
    throw new SplitError("MULTIPLE_REMAINDERS", "Only one destination can take the remainder.");
  }

  const fixedPart = new Map<string, number>();
  let committed = 0;

  for (const item of items) {
    if (item.destinationType === "RECIPIENT" && !item.recipientId) {
      throw new SplitError("MISSING_RECIPIENT", `"${item.label}" needs a recipient.`);
    }
    if (item.mode === "REMAINDER") continue;

    let amount: number;
    if (item.mode === "PERCENT") {
      const bps = item.valueBps;
      if (bps == null || !Number.isInteger(bps) || bps <= 0 || bps > 10_000) {
        throw new SplitError("INVALID_ITEM", `"${item.label}" needs a percentage between 0 and 100.`);
      }
      amount = applyBps(incomeKobo, bps);
    } else {
      const fixed = item.amountKobo;
      if (fixed == null || !Number.isSafeInteger(fixed) || fixed <= 0) {
        throw new SplitError("INVALID_ITEM", `"${item.label}" needs an amount greater than zero.`);
      }
      amount = fixed;
    }
    fixedPart.set(item.id, amount);
    committed += amount;
  }

  if (committed > incomeKobo) {
    throw new SplitError(
      "OVER_ALLOCATED",
      "Your rules add up to more than the income.",
      committed - incomeKobo,
    );
  }

  const remainder = incomeKobo - committed;
  const allocations: Allocation[] = [];

  for (const item of items) {
    const amount = item.mode === "REMAINDER" ? remainder : (fixedPart.get(item.id) ?? 0);
    if (amount <= 0) continue;
    allocations.push({
      itemId: item.id,
      label: item.label,
      destinationType: item.destinationType,
      recipientId: item.recipientId ?? null,
      walletId: item.walletId ?? null,
      amountKobo: amount,
    });
  }

  const allocatedKobo = allocations.reduce((sum, a) => sum + a.amountKobo, 0);
  return {
    incomeKobo,
    allocations,
    allocatedKobo,
    unallocatedKobo: incomeKobo - allocatedKobo,
  };
}

/**
 * Non-throwing variant for UI previews.
 */
export function previewSplit(
  incomeKobo: number,
  items: RuleItemInput[],
): { ok: true; result: SplitResult } | { ok: false; error: SplitError } {
  try {
    return { ok: true, result: computeSplit(incomeKobo, items) };
  } catch (e) {
    if (e instanceof SplitError) return { ok: false, error: e };
    throw e;
  }
}
