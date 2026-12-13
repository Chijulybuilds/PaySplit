import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/rules", "/wallets", "/transactions", "/settings", "/kyc", "/account", "/recipients", "/simulate"];
const AUTH_PAGES = ["/login", "/signup"];

/**
 * Runs before page requests (Next.js 16 "proxy", formerly middleware).
 * It only checks that a session cookie exists, which is a fast first line:
 * signed-out visitors are sent to /login, signed-in users skip /login.
 * Real authorization happens in server code (`requireUser`), which validates
 * the session against the database.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(getSessionCookie(request));

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (AUTH_PAGES.includes(pathname) && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
