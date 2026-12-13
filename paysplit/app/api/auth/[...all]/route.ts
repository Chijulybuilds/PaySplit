import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth/auth";

export const runtime = "nodejs";

// Sign-in, sign-up, sign-out, session and the Google OAuth callback all live here.
export const { GET, POST } = toNextJsHandler(auth);
