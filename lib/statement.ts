/** Pure helpers for statements: CSV building and the human labels shared by the UI. */

export interface StatementRow {
  reference: string;
  date: Date;
  description: string;
  counterparty: string | null;
  category: string | null;
  status: string;
  direction: "CREDIT" | "DEBIT";
  amountKobo: number;
  balanceAfterKobo: number;
}

/**
 * Cells starting with = + - @ (or tab/CR) are run as formulas by Excel and
 * Sheets. Prefixing a quote neutralises that (CSV injection), then standard
 * CSV quoting applies.
 */
export function csvCell(value: string | number | null | undefined): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function nairaString(kobo: number): string {
  const sign = kobo < 0 ? "-" : "";
  const abs = Math.abs(kobo);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export const STATEMENT_HEADERS = [
  "Reference",
  "Date (UTC)",
  "Description",
  "Counterparty",
  "Category",
  "Status",
  "Money in (NGN)",
  "Money out (NGN)",
  "Balance after (NGN)",
] as const;

export function buildStatementCsv(rows: StatementRow[]): string {
  const lines = [STATEMENT_HEADERS.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.reference,
        r.date.toISOString().replace("T", " ").slice(0, 19),
        r.description,
        r.counterparty,
        r.category,
        r.status,
        r.direction === "CREDIT" ? nairaString(r.amountKobo) : "",
        r.direction === "DEBIT" ? nairaString(r.amountKobo) : "",
        nairaString(r.balanceAfterKobo),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

const STATUS_LABEL = {
  PENDING: "Pending",
  SUCCESS: "Success",
  FAILED: "Failed",
  REVERSED: "Refunded",
} as const;

export function transferStatusLabel(status: keyof typeof STATUS_LABEL | null | undefined): string {
  return status ? STATUS_LABEL[status] : "Success";
}
