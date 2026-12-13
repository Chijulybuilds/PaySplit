import { describe, expect, it } from "vitest";
import { computeSplit, SplitError, type RuleItemInput } from "@/lib/split-engine";

const N = (naira: number) => naira * 100; // naira → kobo

const item = (over: Partial<RuleItemInput> & Pick<RuleItemInput, "id" | "mode">): RuleItemInput => ({
  label: over.id,
  destinationType: "RECIPIENT",
  recipientId: "r1",
  ...over,
});

describe("computeSplit", () => {
  it("splits the example from the brief (₦600,000)", () => {
    const result = computeSplit(N(600_000), [
      item({ id: "tithe", mode: "PERCENT", valueBps: 1000 }),
      item({ id: "mum", mode: "FIXED", amountKobo: N(100_000) }),
      item({ id: "brother", mode: "FIXED", amountKobo: N(50_000) }),
      item({ id: "savings", mode: "FIXED", amountKobo: N(200_000), destinationType: "SAVINGS", recipientId: null }),
    ]);

    expect(result.allocations.map((a) => [a.itemId, a.amountKobo])).toEqual([
      ["tithe", N(60_000)],
      ["mum", N(100_000)],
      ["brother", N(50_000)],
      ["savings", N(200_000)],
    ]);
    expect(result.allocatedKobo).toBe(N(410_000));
    expect(result.unallocatedKobo).toBe(N(190_000));
  });

  it("gives the remainder item everything that is left", () => {
    const result = computeSplit(N(100_000), [
      item({ id: "mum", mode: "FIXED", amountKobo: N(30_000) }),
      item({ id: "savings", mode: "REMAINDER", destinationType: "SAVINGS", recipientId: null }),
    ]);
    expect(result.allocations.find((a) => a.itemId === "savings")?.amountKobo).toBe(N(70_000));
    expect(result.unallocatedKobo).toBe(0);
  });

  it("always conserves money: allocated + unallocated = income", () => {
    for (const income of [1, 99, 100, 12_345, 999_999, N(600_000) + 37]) {
      const result = computeSplit(income, [
        item({ id: "a", mode: "PERCENT", valueBps: 3333 }),
        item({ id: "b", mode: "PERCENT", valueBps: 1234 }),
      ]);
      expect(result.allocatedKobo + result.unallocatedKobo).toBe(income);
    }
  });

  it("rounds percentages down and leaves the dust unallocated", () => {
    // 33.33% of 100 kobo = 33.33 → 33
    const result = computeSplit(100, [item({ id: "a", mode: "PERCENT", valueBps: 3333 })]);
    expect(result.allocations[0]?.amountKobo).toBe(33);
    expect(result.unallocatedKobo).toBe(67);
  });

  it("never produces a fractional kobo", () => {
    const result = computeSplit(777, [
      item({ id: "a", mode: "PERCENT", valueBps: 1111 }),
      item({ id: "b", mode: "PERCENT", valueBps: 2222 }),
    ]);
    for (const a of result.allocations) expect(Number.isInteger(a.amountKobo)).toBe(true);
  });

  it("allows rules that use exactly 100% of the income", () => {
    const result = computeSplit(N(1_000), [
      item({ id: "a", mode: "PERCENT", valueBps: 6000 }),
      item({ id: "b", mode: "PERCENT", valueBps: 4000 }),
    ]);
    expect(result.unallocatedKobo).toBe(0);
  });

  it("rejects rules that add up to more than the income, and says by how much", () => {
    try {
      computeSplit(N(100_000), [
        item({ id: "a", mode: "FIXED", amountKobo: N(80_000) }),
        item({ id: "b", mode: "FIXED", amountKobo: N(30_000) }),
      ]);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(SplitError);
      expect((e as SplitError).code).toBe("OVER_ALLOCATED");
      expect((e as SplitError).overByKobo).toBe(N(10_000));
    }
  });

  it("omits a remainder that works out to zero", () => {
    const result = computeSplit(N(100), [
      item({ id: "a", mode: "FIXED", amountKobo: N(100) }),
      item({ id: "rest", mode: "REMAINDER", destinationType: "SAVINGS", recipientId: null }),
    ]);
    expect(result.allocations.map((a) => a.itemId)).toEqual(["a"]);
  });

  it.each([
    ["zero income", 0],
    ["negative income", -5],
    ["fractional income", 10.5],
    ["NaN income", Number.NaN],
  ])("rejects %s", (_name, income) => {
    expect(() => computeSplit(income, [item({ id: "a", mode: "FIXED", amountKobo: 1 })])).toThrow(SplitError);
  });

  it("rejects an empty rule", () => {
    expect(() => computeSplit(1000, [])).toThrowError(/at least one destination/);
  });

  it("rejects two remainder items", () => {
    expect(() =>
      computeSplit(1000, [item({ id: "a", mode: "REMAINDER" }), item({ id: "b", mode: "REMAINDER" })]),
    ).toThrow(expect.objectContaining({ code: "MULTIPLE_REMAINDERS" }));
  });

  it("rejects a recipient item without a recipient", () => {
    expect(() =>
      computeSplit(1000, [item({ id: "a", mode: "FIXED", amountKobo: 100, recipientId: null })]),
    ).toThrow(expect.objectContaining({ code: "MISSING_RECIPIENT" }));
  });

  it.each([0, -1, 10_001, 12.5])("rejects invalid basis points (%s)", (bps) => {
    expect(() => computeSplit(1000, [item({ id: "a", mode: "PERCENT", valueBps: bps })])).toThrow(SplitError);
  });

  it("rejects invalid fixed amounts", () => {
    for (const amountKobo of [0, -100, 1.5]) {
      expect(() => computeSplit(1000, [item({ id: "a", mode: "FIXED", amountKobo })])).toThrow(SplitError);
    }
  });
});
