/**
 * Deterministic offline provider for CI and Playwright ONLY.
 * It is never chosen unless PAYMENT_PROVIDER=mock is set explicitly, so a
 * missing key can't silently turn the live app into a pretend one.
 *
 *  - any 10-digit account resolves to "PAYSPLIT TEST <last4>"
 *  - transfers to an account ending in 9999 FAIL (to exercise retries)
 *  - every other transfer succeeds immediately
 */
import type { PaymentProvider } from "../types";

export const mockProvider: PaymentProvider = {
  id: "mock",
  label: "Mock (CI only)",

  async listBanks() {
    return [
      { name: "Access Bank", code: "044" },
      { name: "GTBank", code: "058" },
      { name: "First Bank of Nigeria", code: "011" },
      { name: "Zenith Bank", code: "057" },
      { name: "UBA", code: "033" },
    ];
  },

  async resolveAccount(accountNumber) {
    return { accountNumber, accountName: `PAYSPLIT TEST ${accountNumber.slice(-4)}` };
  },

  async initiateTransfer({ target, providerRef }) {
    if (target.accountNumber.endsWith("9999")) {
      return { status: "failed", transferCode: null, reason: "Mock: recipient account rejected the transfer." };
    }
    return { status: "success", transferCode: `mock_${providerRef}` };
  },

  async lookupTransfer() {
    return null; // the mock keeps no state
  },

  checkout: {
    async initialize(input) {
      const url = new URL(input.callbackUrl);
      url.searchParams.set("reference", input.reference);
      url.searchParams.set("mock_amount", String(input.amountKobo));
      url.searchParams.set("mock_user", input.userId);
      return { authorizationUrl: url.toString(), reference: input.reference };
    },
    async verify(reference) {
      // The callback route reads the mock amount from its own query string.
      return { reference, amountKobo: 0, paid: true, userId: null };
    },
  },
};
