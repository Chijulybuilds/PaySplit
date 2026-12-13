import { describe, expect, it } from "vitest";
import { checkRuleBudget, parseRuleValue, ruleFormSchema } from "@/lib/rule-form";

const base = {
  name: "Mum's allowance",
  priority: 10,
  destinationType: "RECIPIENT" as const,
  recipientId: "r1",
  mode: "FIXED" as const,
  value: "50,000",
};

describe("ruleFormSchema", () => {
  it("accepts a beneficiary rule", () => {
    expect(ruleFormSchema.safeParse(base).success).toBe(true);
  });

  it("requires a wallet for wallet rules and a beneficiary for beneficiary rules", () => {
    const wallet = ruleFormSchema.safeParse({ ...base, destinationType: "SAVINGS", recipientId: undefined });
    expect(wallet.success).toBe(false);
    const rec = ruleFormSchema.safeParse({ ...base, recipientId: undefined });
    expect(rec.success).toBe(false);
  });

  it("coerces priority from the select box and bounds it", () => {
    expect(ruleFormSchema.parse({ ...base, priority: "3" }).priority).toBe(3);
    expect(ruleFormSchema.safeParse({ ...base, priority: 0 }).success).toBe(false);
    expect(ruleFormSchema.safeParse({ ...base, priority: 1.5 }).success).toBe(false);
  });

  it("requires a name and a value", () => {
    expect(ruleFormSchema.safeParse({ ...base, name: "  " }).success).toBe(false);
    expect(ruleFormSchema.safeParse({ ...base, value: "" }).success).toBe(false);
  });
});

describe("parseRuleValue", () => {
  it("parses naira amounts with commas and the ₦ sign", () => {
    expect(parseRuleValue("FIXED", "₦100,000")).toEqual({ ok: true, mode: "FIXED", amountKobo: 10_000_000 });
  });

  it("parses percentages into basis points", () => {
    expect(parseRuleValue("PERCENT", "12.5%")).toEqual({ ok: true, mode: "PERCENT", valueBps: 1250 });
  });

  it("rejects nonsense, zero and over 100%", () => {
    expect(parseRuleValue("FIXED", "abc").ok).toBe(false);
    expect(parseRuleValue("FIXED", "0").ok).toBe(false);
    expect(parseRuleValue("PERCENT", "101").ok).toBe(false);
    expect(parseRuleValue("PERCENT", "1.234").ok).toBe(false);
  });
});

describe("checkRuleBudget", () => {
  const N = (n: number) => n * 100;

  it("passes the brief's example against a ₦600,000 salary", () => {
    const res = checkRuleBudget(
      [
        { mode: "PERCENT", valueBps: 1000 },
        { mode: "FIXED", amountKobo: N(100_000) },
        { mode: "FIXED", amountKobo: N(50_000) },
        { mode: "FIXED", amountKobo: N(200_000) },
      ],
      N(600_000),
    );
    expect(res).toEqual({ ok: true, allocatedKobo: N(410_000) });
  });

  it("rejects percentages over 100% even with no salary set", () => {
    const res = checkRuleBudget([{ mode: "PERCENT", valueBps: 6000 }, { mode: "PERCENT", valueBps: 5000 }], null);
    expect(res.ok).toBe(false);
  });

  it("rejects rules that pass the monthly salary", () => {
    const res = checkRuleBudget([{ mode: "FIXED", amountKobo: N(700_000) }], N(600_000));
    expect(res.ok).toBe(false);
  });

  it("allows anything within percent limits when salary is unknown", () => {
    expect(checkRuleBudget([{ mode: "FIXED", amountKobo: N(9_000_000) }], null)).toEqual({
      ok: true,
      allocatedKobo: null,
    });
  });
});
