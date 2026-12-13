/**
 * The contract every payment provider implements. The rest of the app only
 * talks to this interface (via `getProvider()`), so HePaid, Paystack and the
 * CI-only mock are interchangeable.
 */

export type ProviderId = "hepaid" | "paystack" | "mock";

export interface Bank {
  name: string;
  code: string;
}

export interface ResolvedAccount {
  accountName: string;
  accountNumber: string;
}

export type ProviderTransferStatus = "success" | "pending" | "failed" | "reversed";

export interface TransferResult {
  status: ProviderTransferStatus;
  /** The provider's own id for the transfer. */
  transferCode: string | null;
  reason?: string;
}

export interface TransferTarget {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  /** Exactly as returned by name enquiry. Some banks fail the transfer if it differs. */
  accountName: string;
  /** Only providers that need a saved recipient (Paystack) use this. */
  providerRecipientCode: string | null;
}

export interface CheckoutSession {
  authorizationUrl: string;
  reference: string;
}

export interface VerifiedPayment {
  reference: string;
  amountKobo: number;
  paid: boolean;
  userId: string | null;
}

export type IdentityType = "Bvn" | "Nin";

export interface VirtualAccountInput {
  /** Our stable reference for this account (also how webhooks find the user). */
  reference: string;
  email: string;
  name: string;
  identity: { type: IdentityType; number: string };
}

export interface VirtualAccount {
  providerId: string;
  reference: string;
  status: "pending" | "active" | "failed" | "deallocated";
  accountNumber: string | null;
  bankName: string | null;
  accountName: string | null;
  failureReason?: string | null;
}

export interface PaymentProvider {
  id: ProviderId;
  label: string;

  listBanks(): Promise<Bank[]>;
  resolveAccount(accountNumber: string, bankCode: string): Promise<ResolvedAccount>;

  /** Optional: create a saved recipient and return its code (Paystack). */
  prepareRecipient?(input: { name: string; accountNumber: string; bankCode: string }): Promise<string>;

  /**
   * Send money. `providerRef` is unique per attempt and doubles as the
   * idempotency key, so calling this twice with the same value can never pay twice.
   * Throws only when the outcome is unknown (network/5xx); definitive refusals
   * are returned as `{ status: "failed" }`.
   */
  initiateTransfer(input: {
    amountKobo: number;
    target: TransferTarget;
    providerRef: string;
    narration: string;
  }): Promise<TransferResult>;

  /** Current state of an attempt, or null if the provider has never seen that reference. */
  lookupTransfer(providerRef: string): Promise<TransferResult | null>;

  /** Hosted checkout (Paystack, mock). HePaid users pay into their virtual account instead. */
  checkout?: {
    initialize(input: {
      email: string;
      amountKobo: number;
      reference: string;
      callbackUrl: string;
      userId: string;
    }): Promise<CheckoutSession>;
    verify(reference: string): Promise<VerifiedPayment>;
  };

  /** Dedicated collection account (HePaid). */
  virtualAccounts?: {
    create(input: VirtualAccountInput): Promise<VirtualAccount>;
  };
}
