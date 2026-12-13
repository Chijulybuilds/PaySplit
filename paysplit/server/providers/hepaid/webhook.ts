import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HePaid signs `${t}.${rawBody}` with HMAC-SHA256, keyed with the full
 * `whsec_…` secret, and sends `HePaid-Signature: t=<unix>,v1=<hex>`.
 * We compare in constant time and reject anything older than the tolerance
 * to stop replays.
 */
export const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export function computeSignature(timestamp: string, rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

export function parseSignatureHeader(header: string | null): { t: string; v1: string[] } | null {
  if (!header) return null;
  let t: string | null = null;
  const v1: string[] = [];
  for (const part of header.split(",")) {
    const [key, ...rest] = part.trim().split("=");
    const value = rest.join("=");
    if (key === "t") t = value;
    if (key === "v1" && value) v1.push(value);
  }
  return t && v1.length ? { t, v1 } : null;
}

export function verifyHePaidSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  const parsed = parseSignatureHeader(header);
  if (!parsed) return false;

  const ts = Number(parsed.t);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > SIGNATURE_TOLERANCE_SECONDS) return false;

  const expected = Buffer.from(computeSignature(parsed.t, rawBody, secret), "utf8");
  return parsed.v1.some((candidate) => {
    const received = Buffer.from(candidate, "utf8");
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}
