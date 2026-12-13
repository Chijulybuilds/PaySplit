/**
 * Payments entry point. The app imports ONLY from here, never from a specific
 * provider folder (webhook routes are the one exception, since each provider
 * signs its own webhooks).
 *
 * Which provider is live is one environment variable: PAYMENT_PROVIDER
 * = hepaid (default) | paystack | mock (CI only).
 */
import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { hepaidProvider } from "./hepaid";
import { mockProvider } from "./mock";
import { paystackProvider } from "./paystack";
import type { PaymentProvider } from "./types";

export type * from "./types";

export function getProvider(): PaymentProvider {
  switch (serverEnv().PAYMENT_PROVIDER) {
    case "paystack":
      return paystackProvider;
    case "mock":
      return mockProvider;
    case "hepaid":
      return hepaidProvider;
  }
}

/** Providers that accept money by hosted checkout (HePaid users pay into their dedicated account instead). */
export function checkoutProvider(): NonNullable<PaymentProvider["checkout"]> {
  const checkout = getProvider().checkout;
  if (!checkout) {
    throw new AppError(
      "Card checkout isn't used with HePaid. Pay your salary into your dedicated account instead.",
      "CHECKOUT_UNAVAILABLE",
    );
  }
  return checkout;
}
