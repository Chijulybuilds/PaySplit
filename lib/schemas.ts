import { z } from "zod";
import { nairaToKobo } from "./money";

export const accountNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, "Account number must be 10 digits");

export const recipientSchema = z.object({
  label: z.string().trim().min(1, "Give this person a label").max(40),
  bankCode: z.string().trim().min(1, "Choose a bank"),
  accountNumber: accountNumberSchema,
});
export type RecipientInput = z.infer<typeof recipientSchema>;

export const lookupSchema = z.object({
  bankCode: z.string().trim().min(1),
  accountNumber: accountNumberSchema,
});

/** A naira amount typed by the user, validated into kobo. */
export const amountNairaSchema = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const kobo = nairaToKobo(v);
    if (kobo == null || kobo <= 0) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount in naira, e.g. 600,000" });
      return z.NEVER;
    }
    return kobo;
  });

export const idSchema = z.string().min(1).max(64);
