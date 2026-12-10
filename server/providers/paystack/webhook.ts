import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack signs the raw request body with HMAC-SHA512 using your secret key
 * and sends the hex digest in `x-paystack-signature`.
 */
export function computeSignature(rawBody: string, secret: string): string {
  return createHmac("sha512", secret).update(rawBody).digest("hex");
}

export function verifySignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = Buffer.from(computeSignature(rawBody, secret), "utf8");
  const received = Buffer.from(signature, "utf8");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}
