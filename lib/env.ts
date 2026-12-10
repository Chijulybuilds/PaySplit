import { z } from "zod";

/**
 * Validated server-side environment. Parsed lazily (on first use) so that
 * `next build` does not need secrets present.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_MOCK: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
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

export function isPaystackMock(): boolean {
  return serverEnv().PAYSTACK_MOCK || !serverEnv().PAYSTACK_SECRET_KEY;
}
