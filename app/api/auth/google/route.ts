import { randomBytes } from "node:crypto";

import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { googleAuthUrl, googleConfigured } from "@/lib/google";
import { OAUTH_COOKIE, stateKey } from "@/lib/oauth-state";
import { cleanCode, REFERRAL_COOKIE } from "@/lib/referrals";

/**
 * Starts Google sign-in.
 *   ?intent=login   (default) sign in or sign up, and ask to send email from Gmail
 *   ?intent=connect connect Gmail sending to the logged-in account
 *   ?consent=1      force the consent screen (needed to get a new refresh token)
 *   ?ref=CODE       referral code for a new account; ?next=/path after login
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const intent = q.get("intent") === "connect" ? "connect" : "login";
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL(intent === "connect" ? "/settings?gmail=unavailable" : "/login?error=google-unavailable", request.url));
  }
  const store = await cookies();
  if (intent === "connect" && !(await getCurrentUser())) return NextResponse.redirect(new URL("/login?next=/settings", request.url));

  const nonce = randomBytes(16).toString("hex");
  const next = q.get("next") ?? "";
  const ref = cleanCode(q.get("ref")) || cleanCode(store.get(REFERRAL_COOKIE)?.value);
  const state = await new SignJWT({ nonce, intent, ref, next: next.startsWith("/") && !next.startsWith("//") ? next : "" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("15m")
    .sign(stateKey());

  store.set(OAUTH_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 15 * 60,
  });
  return NextResponse.redirect(
    googleAuthUrl({ state: nonce, withGmail: true, consent: intent === "connect" || q.get("consent") === "1" }),
  );
}
