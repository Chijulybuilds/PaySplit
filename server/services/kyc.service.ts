import { z } from "zod";
import { AppError } from "@/lib/errors";
import { db } from "@/server/db/prisma";
import { getKycProvider, type IdType } from "@/server/providers/kyc";
import { getProvider } from "@/server/providers";
import { runPendingCycles } from "./cycle.service";
import { notify } from "./notification.service";
import { openDedicatedAccount } from "./virtual-account.service";

export const profileSchema = z.object({
  country: z.literal("NG", { error: "PaySplit supports Nigeria for now." }),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?234|0)?[789][01]\d{8}$/, "Enter a valid Nigerian mobile number, e.g. 803 456 7890"),
});

export const identitySchema = z.object({
  idType: z.enum(["Nin", "Bvn"]),
  idNumber: z.string().trim().regex(/^\d{11}$/, "Enter the 11-digit number."),
  // ~2 MB of base64 is plenty for a selfie and stops oversized uploads early.
  selfie: z.string().min(1000, "Take a photo first.").max(2_800_000, "That photo is too large."),
});

/** +234 normalised, digits only after the country code. */
export function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("234")) return `+${digits}`;
  return `+234${digits.replace(/^0/, "")}`;
}

export async function saveProfile(userId: string, input: z.infer<typeof profileSchema>) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { kycStatus: true } });
  await db.user.update({
    where: { id: userId },
    data: {
      country: input.country,
      phone: normalisePhone(input.phone),
      kycStatus: user.kycStatus === "NOT_STARTED" ? "IN_PROGRESS" : undefined,
    },
  });
}

export type VerifyOutcome =
  | { verified: true; accountOpened: boolean; accountError?: string }
  | { verified: false; reason: string };

/**
 * Verify identity with a selfie. The BVN/NIN lives only in this function's
 * memory: it goes to Dojah (and, on success, to HePaid to open the dedicated
 * account) and is never written to our database. We keep the type and last 4
 * digits so the user can recognise what they used.
 */
export async function verifyIdentity(userId: string, input: z.infer<typeof identitySchema>): Promise<VerifyOutcome> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.kycStatus === "VERIFIED") throw new AppError("You're already verified.", "ALREADY_VERIFIED");
  if (!user.phone) throw new AppError("Add your phone number first.", "PROFILE_INCOMPLETE");

  let result;
  try {
    result = await getKycProvider().verify({
      idType: input.idType as IdType,
      idNumber: input.idNumber,
      selfieBase64: input.selfie,
    });
  } catch (e) {
    // Service trouble is not the user's fault: leave their status alone.
    throw e;
  }

  if (!result.passed) {
    await db.user.update({
      where: { id: userId },
      data: { kycStatus: "REJECTED", kycFailureReason: result.reason ?? "Verification failed." },
    });
    return { verified: false, reason: result.reason ?? "Verification failed." };
  }

  await db.user.update({
    where: { id: userId },
    data: {
      kycStatus: "VERIFIED",
      kycIdType: input.idType,
      kycIdLast4: input.idNumber.slice(-4),
      kycVerifiedAt: new Date(),
      kycFailureReason: null,
    },
  });
  await notify({
    userId,
    type: "KYC_VERIFIED",
    title: "You're verified",
    body: "Your identity is confirmed. You can now send money to beneficiaries.",
    href: "/dashboard",
    dedupeKey: `kyc:${userId}`,
  });

  // Money that arrived before verification was held back: split it now.
  await runPendingCycles(userId).catch((e) => console.error("[kyc] pending cycles failed", e));

  // Open the dedicated collection account while we still hold the number.
  let accountOpened = false;
  let accountError: string | undefined;
  if (getProvider().virtualAccounts) {
    try {
      await openDedicatedAccount(userId, { type: input.idType, number: input.idNumber });
      accountOpened = true;
    } catch (e) {
      accountError = e instanceof Error ? e.message : "We couldn't open your dedicated account yet.";
    }
  }
  return { verified: true, accountOpened, accountError };
}
