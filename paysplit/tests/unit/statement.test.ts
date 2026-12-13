import { describe, expect, it } from "vitest";
import { buildStatementCsv, csvCell, nairaString, STATEMENT_HEADERS, type StatementRow } from "@/lib/statement";
import { nextPayday } from "@/lib/dates";

const row = (over: Partial<StatementRow> = {}): StatementRow => ({
  reference: "PS-20261213-ABC234",
  date: new Date("2026-12-13T10:30:00Z"),
  description: "Transfer to Mum",
  counterparty: "Mum",
  category: "Transfer",
  status: "Success",
  direction: "DEBIT",
  amountKobo: 5_000_000,
  balanceAfterKobo: 1_234_567,
  ...over,
});

describe("csvCell", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('Mum, "the best"')).toBe('"Mum, ""the best"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });

  it("neutralises spreadsheet formulas (CSV injection)", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe(`"'=HYPERLINK(""http://evil"")"`);
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("-5")).toBe("'-5");
    expect(csvCell("@sum")).toBe("'@sum");
  });

  it("leaves ordinary text alone", () => {
    expect(csvCell("Salary")).toBe("Salary");
    expect(csvCell(null)).toBe("");
  });
});

describe("nairaString", () => {
  it("formats kobo exactly, with no float maths", () => {
    expect(nairaString(5)).toBe("0.05");
    expect(nairaString(100)).toBe("1.00");
    expect(nairaString(60_000_050)).toBe("600000.50");
    expect(nairaString(-250)).toBe("-2.50");
  });
});

describe("buildStatementCsv", () => {
  it("puts money in and out in separate columns, with CRLF line endings", () => {
    const csv = buildStatementCsv([
      row(),
      row({ direction: "CREDIT", amountKobo: 60_000_000, description: "Salary", reference: "PS-20261213-ZZZ999" }),
    ]);
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe(STATEMENT_HEADERS.join(","));
    expect(lines[1]).toContain(",,50000.00,12345.67"); // out column, empty in column
    expect(lines[2]).toContain(",600000.00,,12345.67"); // in column, empty out column
    expect(lines).toHaveLength(3);
  });

  it("a statement with no rows still has headers", () => {
    expect(buildStatementCsv([])).toBe(STATEMENT_HEADERS.join(",") + "\r\n");
  });
});

describe("nextPayday", () => {
  it("returns this month if the day hasn't passed", () => {
    expect(nextPayday(25, new Date("2026-12-13T09:00:00Z"))?.toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });

  it("includes today", () => {
    expect(nextPayday(13, new Date("2026-12-13T23:00:00Z"))?.toISOString()).toBe("2026-12-13T00:00:00.000Z");
  });

  it("rolls into next month, including across the year end", () => {
    expect(nextPayday(5, new Date("2026-12-13T09:00:00Z"))?.toISOString()).toBe("2027-01-05T00:00:00.000Z");
  });

  it("returns null when no payday is set or it's invalid", () => {
    expect(nextPayday(null)).toBeNull();
    expect(nextPayday(31)).toBeNull();
  });
});
