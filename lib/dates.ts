/**
 * The next time salary is expected, given the day of month (1-28).
 * Uses UTC calendar days so server and tests agree regardless of timezone.
 */
export function nextPayday(dayOfMonth: number | null | undefined, now: Date = new Date()): Date | null {
  if (!dayOfMonth || dayOfMonth < 1 || dayOfMonth > 28) return null;
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const thisMonth = new Date(Date.UTC(y, m, dayOfMonth));
  const today = new Date(Date.UTC(y, m, now.getUTCDate()));
  return thisMonth >= today ? thisMonth : new Date(Date.UTC(y, m + 1, dayOfMonth));
}

/** "Nov 25, 2026" */
export function formatDay(date: Date): string {
  return date.toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "Nov 21, 2025 | 12:00PM" in Lagos time, as in the designs. */
export function formatDateTime(date: Date): string {
  const d = date.toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric", timeZone: "Africa/Lagos" });
  const t = date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" })
    .replace(" ", "");
  return `${d} | ${t}`;
}
