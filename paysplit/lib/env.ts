import { z } from "zod";

/**
 * Validated server-side environment. Parsed lazily (on first use) so that
 * `next build` does not need secrets present.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  // Which payment sandbox is live. `mock` exists for CI/Playwright only.
  PAYMENT_PROVIDER: z.enum(["hepaid", "paystack", "mock"]).default("hepaid"),
  HEPAID_SECRET_KEY: z.string().optional(),
  HEPAID_WEBHOOK_SECRET: z.string().optional(),
  HEPAID_BASE_URL: z.string().url().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  // Identity verification (Dojah sandbox). `mock` exists for CI/Playwright only.
  KYC_PROVIDER: z.enum(["dojah", "mock"]).default("dojah"),
  DOJAH_APP_ID: z.string().optional(),
  DOJAH_SECRET_KEY: z.string().optional(),
  DOJAH_BASE_URL: z.string().url().default("https://sandbox.dojah.io"),

  // Email (ZeptoMail SMTP). Without these, in-app notifications still work and emails are skipped.
  SMTP_HOST: z.string().default("smtp.zeptomail.com"),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().default("emailapikey"),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),

  CRON_SECRET: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment variables: ${fields}`);
  }
  cached = parsed.data;
  return cached;
}
