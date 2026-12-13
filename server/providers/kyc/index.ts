/**
 * Identity verification. The app only talks to this file.
 *
 * Provider: Dojah (sandbox by default). Selfie checks need a BVN or NIN plus a
 * photo, and are two calls:
 *   1. POST /api/v1/ml/liveness         is it a live person, not a photo of a photo?
 *   2. POST /api/v1/kyc/{nin|bvn}/verify  does the selfie match the government record?
 * Dojah wants the secret key in `Authorization` WITHOUT "Bearer", plus an `AppId` header.
 *
 * `KYC_PROVIDER=mock` exists for CI only and is never a fallback.
 */
import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export type IdType = "Nin" | "Bvn";

export interface KycResult {
  passed: boolean;
  /** Safe-to-show reason when `passed` is false. */
  reason?: string;
}

export interface KycProvider {
  verify(input: { idType: IdType; idNumber: string; selfieBase64: string }): Promise<KycResult>;
}

/** Strip a data-URL prefix: Dojah wants raw base64. */
export function cleanBase64(image: string): string {
  return image.replace(/^data:image\/[a-zA-Z+.-]+;base64,/, "").replace(/\s/g, "");
}

async function dojahPost<T>(path: string, body: unknown): Promise<T> {
  const env = serverEnv();
  if (!env.DOJAH_APP_ID || !env.DOJAH_SECRET_KEY) {
    throw new AppError("Identity verification isn't configured yet.", "KYC_NOT_CONFIGURED", 503);
  }
  let res: Response;
  try {
    res = await fetch(`${env.DOJAH_BASE_URL.replace(/\/+$/, "")}${path}`, {
      method: "POST",
      headers: {
        Authorization: env.DOJAH_SECRET_KEY, // as-is, no "Bearer"
        AppId: env.DOJAH_APP_ID,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
  } catch (e) {
    throw new AppError(
      `Could not reach the verification service (${e instanceof Error ? e.message : "network error"}).`,
      "KYC_UNREACHABLE",
      502,
    );
  }

  const json = (await res.json().catch(() => null)) as { entity?: T; error?: string } | null;
  if (!res.ok || !json?.entity) {
    const friendly: Record<number, string> = {
      400: "We couldn't read that. Check the number and retake the photo.",
      401: "The verification service rejected our credentials.",
      402: "The verification service is out of credits.",
      404: "We couldn't find that ID number.",
      429: "Too many attempts. Wait a minute and try again.",
    };
    throw new AppError(friendly[res.status] ?? json?.error ?? `Verification failed (HTTP ${res.status}).`, "KYC_ERROR", 502);
  }
  return json.entity;
}

interface LivenessEntity {
  liveness?: { liveness_check?: boolean; liveness_probability?: number };
  face?: { face_detected?: boolean; multiface_detected?: boolean; message?: string };
}
interface VerifyEntity {
  selfie_verification?: { confidence_value?: number; match?: boolean };
}

export const dojahProvider: KycProvider = {
  async verify({ idType, idNumber, selfieBase64 }) {
    const image = cleanBase64(selfieBase64);

    const live = await dojahPost<LivenessEntity>("/api/v1/ml/liveness", { image });
    if (live.face?.multiface_detected) {
      return { passed: false, reason: "More than one face was in the photo. Retake it alone." };
    }
    if (live.face && live.face.face_detected === false) {
      return { passed: false, reason: "We couldn't see a face. Retake the photo in good light." };
    }
    if (!live.liveness?.liveness_check) {
      return { passed: false, reason: "The liveness check failed. Take a fresh photo of yourself, not of a screen or photo." };
    }

    const path = idType === "Nin" ? "/api/v1/kyc/nin/verify" : "/api/v1/kyc/bvn/verify";
    const match = await dojahPost<VerifyEntity>(path, {
      [idType === "Nin" ? "nin" : "bvn"]: idNumber,
      selfie_image: image,
    });
    if (!match.selfie_verification?.match) {
      return { passed: false, reason: "Your photo didn't match the ID on record. Try again, or check the number." };
    }
    return { passed: true };
  },
};

const mockProvider: KycProvider = {
  async verify() {
    return { passed: true };
  },
};

export function getKycProvider(): KycProvider {
  return serverEnv().KYC_PROVIDER === "mock" ? mockProvider : dojahProvider;
}
