/**
 * Money helpers. Every amount in PaySplit is an integer number of kobo
 * (1 NGN = 100 kobo). Floats never touch money.
 */

export const KOBO_PER_NAIRA = 100;

/** Hard cap per income event (NGN 10,000,000) — keeps us inside Postgres INT. */
export const MAX_INCOME_KOBO = 10_000_000 * KOBO_PER_NAIRA;

/**
 * Parse a user-entered naira string ("600,000", "600000.50") into kobo.
 * Returns null for anything that is not a valid non-negative amount with at
 * most two decimal places. Uses string maths — no float rounding.
 */
export function nairaToKobo(input: string | number): number | null {
  const raw = String(input).replace(/[,\s₦]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const [whole = "0", frac = ""] = raw.split(".");
  const kobo = Number(whole) * KOBO_PER_NAIRA + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) ? kobo : null;
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
});

const nairaCompactFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNaira(kobo: number, opts: { compact?: boolean } = {}): string {
  const naira = kobo / KOBO_PER_NAIRA;
  return opts.compact && kobo % KOBO_PER_NAIRA === 0
    ? nairaCompactFormatter.format(naira)
    : nairaFormatter.format(naira);
}

/** Convert a percentage (12.5) into basis points (1250). */
export function percentToBps(percent: number): number {
  return Math.round(percent * 100);
}

export function bpsToPercent(bps: number): number {
  return bps / 100;
}

/** Floor(amount × bps / 10_000) using safe integer maths. */
export function applyBps(amountKobo: number, bps: number): number {
  return Math.floor((amountKobo * bps) / 10_000);
}
