import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export const HEPAID_TEST_BASE_URL = "https://hepaid-be-dev-14573850302.europe-west1.run.app/v1";

interface Envelope<T> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; details?: unknown } | null;
}

/** A refusal from HePaid with its stable machine-readable code. */
export class HePaidError extends AppError {
  constructor(
    message: string,
    public readonly providerCode: string,
    public readonly httpStatus: number,
  ) {
    super(message, `HEPAID_${providerCode.toUpperCase()}`, 502);
  }

  /** 4xx = HePaid understood the request and said no (safe to treat as final). 5xx = outcome unknown. */
  get isDefinitive(): boolean {
    return this.httpStatus >= 400 && this.httpStatus < 500 && this.httpStatus !== 409 && this.httpStatus !== 429;
  }
}

const FRIENDLY: Record<string, string> = {
  insufficient_balance: "The HePaid sandbox balance is too low to send this transfer.",
  invalid_recipient: "We couldn't find an account with that number at that bank.",
  identity_required: "A BVN or NIN is required to open a dedicated account.",
  no_gateway_available: "HePaid has no gateway available for this in test mode right now.",
  virtual_accounts_not_available_for_split: "Dedicated accounts aren't available for this product in test mode.",
  transfers_not_available: "Transfers aren't enabled for this HePaid product yet.",
  product_disabled: "This HePaid product is disabled.",
  rate_limited: "HePaid is rate limiting requests. Try again in a minute.",
  gateway_unavailable: "HePaid's banking partner is unavailable. Try again shortly.",
};

export interface HePaidRequest {
  method?: "GET" | "POST";
  query?: Record<string, string>;
  body?: unknown;
  /** Required by HePaid on every POST. */
  idempotencyKey?: string;
}

export async function hepaidRequest<T>(path: string, init: HePaidRequest = {}): Promise<T> {
  const env = serverEnv();
  const secret = env.HEPAID_SECRET_KEY;
  if (!secret) throw new AppError("HePaid is not configured.", "HEPAID_NOT_CONFIGURED", 500);

  const method = init.method ?? "GET";
  if (method === "POST" && !init.idempotencyKey) {
    throw new Error("hepaidRequest: POST needs an idempotencyKey");
  }

  const base = (env.HEPAID_BASE_URL ?? HEPAID_TEST_BASE_URL).replace(/\/+$/, "");
  const url = new URL(`${base}${path}`);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, v);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey.slice(0, 255) } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
  } catch (e) {
    throw new AppError(
      `Could not reach HePaid (${e instanceof Error ? e.message : "network error"}).`,
      "HEPAID_UNREACHABLE",
      502,
    );
  }

  let json: Envelope<T> | null = null;
  try {
    json = (await res.json()) as Envelope<T>;
  } catch {
    // not JSON: handled below
  }

  if (!res.ok || !json?.success || json.data == null) {
    const code = json?.error?.code ?? `http_${res.status}`;
    const message = FRIENDLY[code] ?? json?.error?.message ?? `HePaid returned HTTP ${res.status}.`;
    throw new HePaidError(message, code, res.status);
  }
  return json.data;
}
