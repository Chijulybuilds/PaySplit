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
  transferCode: string | null;
  reason?: string;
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
