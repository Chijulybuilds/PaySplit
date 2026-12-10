import { describe, expect, it } from "vitest";
import { parseRuleItems, type RuleItemFormValues } from "@/lib/rule-form";

const saving = (over: Partial<RuleItemFormValues> = {}): RuleItemFormValues => ({
  label: "Savings",
  destinationType: "SAVINGS",
  recipientId: "",
  mode: "FIXED",
  value: "200,000",
  ...over,
});

describe("parseRuleItems", () => {
  it("turns typed values into engine input (kobo and basis points)", () => {
    const parsed = parseRuleItems([
      saving(),
      saving({ label: "Tithe", mode: "PERCENT", value: "10%" }),
      saving({ label: "Mum", destinationType: "RECIPIENT", recipientId: "r1", value: "100000" }),
    ]);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.items[0]).toMatchObject({ mode: "FIXED", amountKobo: 20_000_000 });
    expect(parsed.items[1]).toMatchObject({ mode: "PERCENT", valueBps: 1000 });
    expect(parsed.items[2]).toMatchObject({ recipientId: "r1", amountKobo: 10_000_000 });
  });

  it("explains bad numbers in plain words", () => {
    const parsed = parseRuleItems([saving({ value: "lots" })]);
    expect(parsed).toEqual({ ok: false, error: expect.stringContaining("amount in naira") });
  });

  it("requires a recipient for person destinations", () => {
    const parsed = parseRuleItems([saving({ destinationType: "RECIPIENT", recipientId: "" })]);
    expect(parsed).toEqual({ ok: false, error: expect.stringContaining("choose a recipient") });
  });

  it("rejects percentages over 100 in total", () => {
    const parsed = parseRuleItems([
      saving({ mode: "PERCENT", value: "70" }),
      saving({ label: "B", mode: "PERCENT", value: "40" }),
    ]);
    expect(parsed).toEqual({ ok: false, error: expect.stringContaining("more than 100%") });
  });

  it("rejects more than one remainder", () => {
    const parsed = parseRuleItems([saving({ mode: "REMAINDER" }), saving({ label: "B", mode: "REMAINDER" })]);
    expect(parsed.ok).toBe(false);
  });
});
