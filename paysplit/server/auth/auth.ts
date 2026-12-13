import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/server/db/prisma";

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/**
 * Authentication, stored in the same Neon database as everything else.
 *
 *  - "Continue with Google" (enabled as soon as GOOGLE_CLIENT_ID / SECRET are set)
 *  - email + password as a fallback
 *
 * Google redirect URI to register in Google Cloud Console:
 *   {BETTER_AUTH_URL}/api/auth/callback/google
 */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Demo build: no email provider, so sign-up signs you straight in.
    requireEmailVerification: false,
    autoSignIn: true,
  },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Lets server actions set the session cookie (must be the last plugin).
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
