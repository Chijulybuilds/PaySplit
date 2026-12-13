import { describe, expect, it } from "vitest";
import { computeSignature, verifySignature } from "@/server/providers/paystack/webhook";

const secret = "sk_test_secret";
const body = JSON.stringify({ event: "charge.success", data: { reference: "abc", amount: 60_000_000 } });

describe("paystack webhook signature", () => {
  it("accepts a correctly signed body", () => {
    expect(verifySignature(body, computeSignature(body, secret), secret)).toBe(true);
  });

  it("rejects a tampered body", () => {
    const sig = computeSignature(body, secret);
    expect(verifySignature(body.replace("60000000", "99999999"), sig, secret)).toBe(false);
  });

  it("rejects the wrong secret", () => {
    expect(verifySignature(body, computeSignature(body, "other"), secret)).toBe(false);
  });

  it("rejects a missing or malformed signature", () => {
    expect(verifySignature(body, null, secret)).toBe(false);
    expect(verifySignature(body, "", secret)).toBe(false);
    expect(verifySignature(body, "deadbeef", secret)).toBe(false);
  });
});
