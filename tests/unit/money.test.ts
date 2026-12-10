import { describe, expect, it } from "vitest";
import { applyBps, formatNaira, nairaToKobo, percentToBps } from "@/lib/money";

describe("nairaToKobo", () => {
  it.each([
    ["600000", 60_000_000],
    ["600,000", 60_000_000],
    ["₦600,000.50", 60_000_050],
    ["0.1", 10],
    ["0.05", 5],
    ["19.99", 1_999],
    [250, 25_000],
  ])("parses %s", (input, expected) => {
    expect(nairaToKobo(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.234", "1e6", "12.", ".5", "1,00,0.0.0"])("rejects %j", (input) => {
    expect(nairaToKobo(input)).toBeNull();
  });

  it("is exact where floating point is not (0.1 + 0.2 style)", () => {
    expect(nairaToKobo("1.15")).toBe(115);
    expect(nairaToKobo("8.2")).toBe(820);
  });
});

describe("applyBps / percentToBps", () => {
  it("converts percentages to basis points", () => {
    expect(percentToBps(10)).toBe(1000);
    expect(percentToBps(12.5)).toBe(1250);
    expect(percentToBps(33.33)).toBe(3333);
  });

  it("applies basis points with floor rounding", () => {
    expect(applyBps(60_000_000, 1000)).toBe(6_000_000);
    expect(applyBps(100, 3333)).toBe(33);
    expect(applyBps(1, 9999)).toBe(0);
  });
});

describe("formatNaira", () => {
  it("formats kobo as naira", () => {
    expect(formatNaira(60_000_000, { compact: true })).toContain("600,000");
    expect(formatNaira(12_345)).toContain("123.45");
  });
});
