import { AppError } from "@/lib/errors";
import type {
  Bank,
  PaymentProvider,
  ProviderTransferStatus,
  ResolvedAccount,
  TransferResult,
  VirtualAccount,
} from "../types";
import { HePaidError, hepaidRequest } from "./client";

interface HePaidTransfer {
  id: string;
  reference: string;
  status: "Pending" | "Processing" | "Succeeded" | "Failed" | "Reversed";
  failureReason?: string | null;
}

interface HePaidVirtualAccount {
  id: string;
  reference: string;
  status: "Pending" | "Active" | "Deallocated" | "Failed";
  accounts?: { bankCode: string; bankName: string; accountNumber: string; accountName: string }[];
  failureReason?: string | null;
}

/** HePaid status → ours. Exported for the webhook handler and tests. */
export function mapTransferStatus(status: string): ProviderTransferStatus {
  switch (status) {
    case "Succeeded":
      return "success";
    case "Failed":
      return "failed";
    case "Reversed":
      return "reversed";
    default:
      return "pending"; // Pending, Processing
  }
}

function toResult(t: HePaidTransfer): TransferResult {
  return { status: mapTransferStatus(t.status), transferCode: t.id, reason: t.failureReason ?? undefined };
}

let bankCache: { at: number; banks: Bank[] } | null = null;
const BANK_TTL_MS = 10 * 60_000;

export const MIN_TRANSFER_KOBO = 100; // HePaid minimum: ₦1

export const hepaidProvider: PaymentProvider = {
  id: "hepaid",
  label: "HePaid",

  async listBanks() {
    if (bankCache && Date.now() - bankCache.at < BANK_TTL_MS) return bankCache.banks;
    const data = await hepaidRequest<{ code: string; name: string }[]>("/banks", {
      query: { currency: "NGN" },
    });
    const seen = new Set<string>();
    const banks = data
      .filter((b) => (seen.has(b.code) ? false : (seen.add(b.code), true)))
      .map((b) => ({ name: b.name, code: b.code }))
      .sort((a, b) => a.name.localeCompare(b.name));
    bankCache = { at: Date.now(), banks };
    return banks;
  },

  async resolveAccount(accountNumber, bankCode): Promise<ResolvedAccount> {
    const data = await hepaidRequest<{ accountName: string; accountNumber: string }>("/banks/resolve", {
      query: { currency: "NGN", bankCode, accountNumber },
    });
    return { accountName: data.accountName, accountNumber: data.accountNumber };
  },

  async initiateTransfer({ amountKobo, target, providerRef, narration }) {
    if (amountKobo < MIN_TRANSFER_KOBO) {
      return { status: "failed", transferCode: null, reason: "HePaid's minimum transfer is ₦1." };
    }
    try {
      const data = await hepaidRequest<HePaidTransfer>("/transfers", {
        method: "POST",
        idempotencyKey: providerRef,
        body: {
          reference: providerRef,
          amount: amountKobo,
          currency: "NGN",
          narration: narration.slice(0, 100),
          recipient: {
            bankCode: target.bankCode,
            bankName: target.bankName,
            accountNumber: target.accountNumber,
            accountName: target.accountName,
          },
        },
      });
      return toResult(data);
    } catch (e) {
      if (e instanceof HePaidError) {
        // The reference already exists: an earlier call got through. Report its real state.
        if (e.providerCode === "duplicate_reference" || e.providerCode === "idempotency_in_progress") {
          const existing = await this.lookupTransfer(providerRef);
          if (existing) return existing;
        }
        if (e.isDefinitive) return { status: "failed", transferCode: null, reason: e.message };
      }
      throw e; // outcome unknown: caller must not assume failure OR success
    }
  },

  async lookupTransfer(providerRef) {
    try {
      const data = await hepaidRequest<HePaidTransfer>(`/transfers/${encodeURIComponent(providerRef)}`);
      return toResult(data);
    } catch (e) {
      if (e instanceof HePaidError && e.httpStatus === 404) return null;
      throw e;
    }
  },

  virtualAccounts: {
    async create(input): Promise<VirtualAccount> {
      const data = await hepaidRequest<HePaidVirtualAccount>("/virtual-accounts", {
        method: "POST",
        // Same reference → same key, so a double click can never open two accounts.
        idempotencyKey: `va:${input.reference}`,
        body: {
          reference: input.reference,
          customer: { email: input.email, name: input.name.slice(0, 200) },
          accountName: input.name.slice(0, 100),
          currency: "NGN",
          identity: { type: input.identity.type, number: input.identity.number },
        },
      });
      const first = data.accounts?.[0];
      const status = data.status.toLowerCase() as VirtualAccount["status"];
      if (status === "failed") {
        throw new AppError(data.failureReason ?? "HePaid couldn't open the account.", "VIRTUAL_ACCOUNT_FAILED");
      }
      return {
        providerId: data.id,
        reference: data.reference,
        status,
        accountNumber: first?.accountNumber ?? null,
        bankName: first?.bankName ?? null,
        accountName: first?.accountName ?? null,
        failureReason: data.failureReason,
      };
    },
  },
};
