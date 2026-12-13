import { describe, expect, it } from "vitest";
import {
  computeSignature,
  parseSignatureHeader,
  SIGNATURE_TOLERANCE_SECONDS,
  verifyHePaidSignature,
} from "@/server/providers/hepaid/webhook";

const secret = "whsec_unit_test_secret";
const body = JSON.stringify({ id: "evt_1", type: "transfer.succeeded", data: { reference: "ps_x_0_a1" } });
const now = 1_800_000_000;

function header(t: number, rawBody = body, key = secret) {
  return `t=${t},v1=${computeSignature(String(t), rawBody, key)}`;
}

describe("HePaid webhook signature", () => {
  it("accepts a correctly signed, fresh body", () => {
    expect(verifyHePaidSignature(body, header(now), secret, now)).toBe(true);
  });

  it("rejects a tampered body", () => {
    expect(verifyHePaidSignature(body.replace("a1", "a2"), header(now), secret, now)).toBe(false);
  });

  it("rejects the wrong secret", () => {
    expect(verifyHePaidSignature(body, header(now, body, "whsec_other"), secret, now)).toBe(false);
  });

  it("rejects a replay older than the tolerance", () => {
    const old = now - SIGNATURE_TOLERANCE_SECONDS - 1;
    expect(verifyHePaidSignature(body, header(old), secret, now)).toBe(false);
  });

  it("rejects missing or malformed headers", () => {
    expect(verifyHePaidSignature(body, null, secret, now)).toBe(false);
    expect(verifyHePaidSignature(body, "garbage", secret, now)).toBe(false);
    expect(verifyHePaidSignature(body, `t=${now}`, secret, now)).toBe(false);
  });

  it("accepts any matching v1 when several are sent (secret rotation)", () => {
    const good = computeSignature(String(now), body, secret);
    expect(verifyHePaidSignature(body, `t=${now},v1=deadbeef,v1=${good}`, secret, now)).toBe(true);
  });

  it("parses the header", () => {
    expect(parseSignatureHeader("t=123,v1=abc")).toEqual({ t: "123", v1: ["abc"] });
  });
});
