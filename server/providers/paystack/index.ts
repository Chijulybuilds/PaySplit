import { AppError } from "@/lib/errors";
import type { PaymentProvider, TransferResult } from "../types";
import { paystackRequest } from "./client";

function mapStatus(status: string): TransferResult["status"] {
  if (status === "success") return "success";
  if (status === "failed") return "failed";
  if (status === "reversed") return "reversed";
  return "pending";
}

export const paystackProvider: PaymentProvider = {
  id: "paystack",
  label: "Paystack",

  async listBanks() {
    const data = await paystackRequest<{ name: string; code: string }[]>(
      "/bank?country=nigeria&currency=NGN&perPage=100",
    );
    const seen = new Set<string>();
    return data
      .filter((b) => (seen.has(b.code) ? false : (seen.add(b.code), true)))
      .map((b) => ({ name: b.name, code: b.code }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async resolveAccount(accountNumber, bankCode) {
    const data = await paystackRequest<{ account_name: string; account_number: string }>(
      `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
    );
    return { accountName: data.account_name, accountNumber: data.account_number };
  },

  async prepareRecipient(input) {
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
  },

  async initiateTransfer({ amountKobo, target, providerRef, narration }) {
    if (!target.providerRecipientCode) {
      throw new AppError("Paystack recipient missing.", "PAYSTACK_RECIPIENT_MISSING");
    }
    const data = await paystackRequest<{ status: string; transfer_code: string }>("/transfer", {
      method: "POST",
      body: {
        source: "balance",
        amount: amountKobo,
        recipient: target.providerRecipientCode,
        reason: narration,
        reference: providerRef, // Paystack rejects a reference it has seen, so a retry can't double-pay
      },
    });
    if (data.status === "otp") {
      return {
        status: "failed",
        transferCode: data.transfer_code,
        reason:
          "Paystack is asking for an OTP. Turn off transfer OTP in Settings → Preferences on the test dashboard.",
      };
    }
    return { status: mapStatus(data.status), transferCode: data.transfer_code };
  },

  async lookupTransfer(providerRef) {
    try {
      const data = await paystackRequest<{ status: string; transfer_code: string }>(
        `/transfer/verify/${encodeURIComponent(providerRef)}`,
      );
      return { status: mapStatus(data.status), transferCode: data.transfer_code };
    } catch (e) {
      if (e instanceof AppError && /not found/i.test(e.message)) return null;
      throw e;
    }
  },

  checkout: {
    async initialize(input) {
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
    },

    async verify(reference) {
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
    },
  },
};
