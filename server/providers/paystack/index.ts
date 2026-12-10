/**
 * Paystack adapter — the ONLY file the rest of the app imports from for
 * payments. Everything provider-specific stays behind these functions, which
 * also makes a deterministic mock mode possible (PAYSTACK_MOCK=true, or no
 * secret key configured) for CI, Playwright and offline demos.
 *
 * Mock rules, so behaviour is predictable:
 *  - any 10-digit account resolves to "PAYSPLIT TEST <last4>"
 *  - transfers to an account ending in 9999 FAIL (use it to demo retries)
 *  - every other transfer succeeds immediately
 */

import { isPaystackMock } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { paystackRequest } from "./client";
import type {
  Bank,
  CheckoutSession,
  ResolvedAccount,
  TransferResult,
  VerifiedPayment,
} from "./types";

export type * from "./types";

const MOCK_BANKS: Bank[] = [
  { name: "Access Bank", code: "044" },
  { name: "GTBank", code: "058" },
  { name: "First Bank of Nigeria", code: "011" },
  { name: "Zenith Bank", code: "057" },
  { name: "UBA", code: "033" },
  { name: "Kuda Microfinance Bank", code: "50211" },
  { name: "OPay", code: "999992" },
  { name: "Test Bank (Paystack)", code: "001" },
];

export async function listBanks(): Promise<Bank[]> {
  if (isPaystackMock()) return MOCK_BANKS;
  const data = await paystackRequest<{ name: string; code: string }[]>(
    "/bank?country=nigeria&currency=NGN&perPage=100",
  );
  const seen = new Set<string>();
  return data
    .filter((b) => (seen.has(b.code) ? false : (seen.add(b.code), true)))
    .map((b) => ({ name: b.name, code: b.code }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function resolveAccount(
  accountNumber: string,
  bankCode: string,
): Promise<ResolvedAccount> {
  if (isPaystackMock()) {
    return { accountNumber, accountName: `PAYSPLIT TEST ${accountNumber.slice(-4)}` };
  }
  const data = await paystackRequest<{ account_name: string; account_number: string }>(
    `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
  );
  return { accountName: data.account_name, accountNumber: data.account_number };
}

export async function createTransferRecipient(input: {
  name: string;
  accountNumber: string;
  bankCode: string;
}): Promise<string> {
  if (isPaystackMock()) return `RCP_mock_${input.accountNumber}`;
  const data = await paystackRequest<{ recipient_code: string }>("/transferrecipient", {
    method: "POST",
    body: {
      type: "nuban",
      name: input.name,
      account_number: input.accountNumber,
      bank_code: input.bankCode,
      currency: "NGN",
    },
  });
  return data.recipient_code;
}

export async function initiateTransfer(input: {
  amountKobo: number;
  recipientCode: string;
  reference: string;
  reason: string;
}): Promise<TransferResult> {
  if (isPaystackMock()) {
    if (input.recipientCode.endsWith("9999")) {
      return { status: "failed", transferCode: null, reason: "Mock: recipient account rejected the transfer." };
    }
    return { status: "success", transferCode: `TRF_mock_${input.reference}` };
  }

  const data = await paystackRequest<{ status: string; transfer_code: string }>("/transfer", {
    method: "POST",
    body: {
      source: "balance",
      amount: input.amountKobo,
      recipient: input.recipientCode,
      reason: input.reason,
      reference: input.reference,
    },
  });

  if (data.status === "otp") {
    return {
      status: "failed",
      transferCode: data.transfer_code,
      reason: "Paystack is asking for an OTP. Disable transfer OTP in Settings → Preferences on the test dashboard.",
    };
  }
  return {
    status: data.status === "success" ? "success" : "pending",
    transferCode: data.transfer_code,
  };
}

export async function verifyTransfer(reference: string): Promise<TransferResult> {
  if (isPaystackMock()) {
    return { status: "success", transferCode: `TRF_mock_${reference}` };
  }
  const data = await paystackRequest<{ status: string; transfer_code: string; reason?: string }>(
    `/transfer/verify/${encodeURIComponent(reference)}`,
  );
  const status =
    data.status === "success"
      ? "success"
      : data.status === "failed"
        ? "failed"
        : data.status === "reversed"
          ? "reversed"
          : "pending";
  return { status, transferCode: data.transfer_code };
}

export async function initializeCheckout(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  userId: string;
}): Promise<CheckoutSession> {
  if (isPaystackMock()) {
    // No real checkout in mock mode: bounce straight to our callback.
    const url = new URL(input.callbackUrl);
    url.searchParams.set("reference", input.reference);
    url.searchParams.set("mock_amount", String(input.amountKobo));
    url.searchParams.set("mock_user", input.userId);
    return { authorizationUrl: url.toString(), reference: input.reference };
  }
  const data = await paystackRequest<{ authorization_url: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: {
        email: input.email,
        amount: input.amountKobo,
        reference: input.reference,
        callback_url: input.callbackUrl,
        currency: "NGN",
        metadata: { userId: input.userId, purpose: "salary" },
      },
    },
  );
  return { authorizationUrl: data.authorization_url, reference: data.reference };
}

export async function verifyPayment(reference: string): Promise<VerifiedPayment> {
  if (isPaystackMock()) {
    throw new AppError("Mock payments are verified from the callback parameters.", "MOCK_VERIFY");
  }
  const data = await paystackRequest<{
    status: string;
    reference: string;
    amount: number;
    metadata?: { userId?: string } | null;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);
  return {
    reference: data.reference,
    amountKobo: data.amount,
    paid: data.status === "success",
    userId: data.metadata?.userId ?? null,
  };
}
