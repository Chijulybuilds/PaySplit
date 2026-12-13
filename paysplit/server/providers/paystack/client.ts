import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const BASE_URL = "https://api.paystack.co";

interface PaystackEnvelope<T> {
  status: boolean;
  message: string;
  data: T;
}

/**
 * Thin typed wrapper over Paystack's REST API.
 * Throws AppError with Paystack's own message so the UI can show it.
 */
export async function paystackRequest<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<T> {
  const secret = serverEnv().PAYSTACK_SECRET_KEY;
  if (!secret) throw new AppError("Paystack is not configured.", "PAYSTACK_NOT_CONFIGURED", 500);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    throw new AppError(
      `Could not reach Paystack (${e instanceof Error ? e.message : "network error"}).`,
      "PAYSTACK_UNREACHABLE",
      502,
    );
  }

  let json: PaystackEnvelope<T> | null = null;
  try {
    json = (await res.json()) as PaystackEnvelope<T>;
  } catch {
    // fall through to the generic error below
  }

  if (!res.ok || !json?.status) {
    throw new AppError(json?.message ?? `Paystack returned HTTP ${res.status}.`, "PAYSTACK_ERROR", 502);
  }
  return json.data;
}
