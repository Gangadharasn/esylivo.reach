import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { exchangeCode, GMAIL_SEND_SCOPE, googleProfile } from "@/lib/google";
import { OAUTH_COOKIE, stateKey } from "@/lib/oauth-state";
import { prisma } from "@/lib/prisma";
import { completeLogin, onNewAccount } from "@/lib/signup";

type State = { nonce: string; intent: "login" | "connect"; ref: string; next: string };

export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  const q = request.nextUrl.searchParams;
  const store = await cookies();
  const cookie = store.get(OAUTH_COOKIE)?.value;
  store.delete(OAUTH_COOKIE);

  let state: State;
  try {
    state = (await jwtVerify(cookie ?? "", stateKey())).payload as unknown as State;
  } catch {
    return to("/login?error=google-expired");
  }
  if (!q.get("state") || q.get("state") !== state.nonce) return to("/login?error=google-expired");

  const failPath = state.intent === "connect" ? "/settings?gmail=cancelled" : "/login?error=google-cancelled";
  const code = q.get("code");
  if (q.get("error") || !code) return to(failPath);

  try {
    const tokens = await exchangeCode(code);
    const profile = await googleProfile(tokens.access_token);
    const email = profile.email?.toLowerCase();
    if (!email || !profile.email_verified) return to("/login?error=google-unverified");

    const gmailGranted = (tokens.scope ?? "").split(" ").includes(GMAIL_SEND_SCOPE);
    const gmail = gmailGranted && tokens.refresh_token ? { gmailEmail: email, gmailRefreshToken: encrypt(tokens.refresh_token) } : {};
    // Google only returns a refresh token on the consent screen; if we have none yet, ask once more.
    const needsConsent = (hasToken: boolean) => gmailGranted && !tokens.refresh_token && !hasToken;

    // ---- Connect Gmail to the logged-in account ----
    if (state.intent === "connect") {
      const user = await getCurrentUser();
      if (!user) return to("/login?next=/settings");
      if (!gmailGranted) return to("/settings?gmail=denied");
      if (!tokens.refresh_token) return to("/api/auth/google?intent=connect&consent=1");
      await prisma.user.update({
        where: { id: user.id },
        // Same address as the account: also link Google sign-in to it.
        data: { ...gmail, ...(email === user.email && !user.googleId ? { googleId: profile.sub } : {}) },
      });
      return to("/settings?gmail=connected");
    }

    // ---- Sign in or sign up ----
    let user =
      (await prisma.user.findFirst({ where: { googleId: profile.sub } })) ?? (await prisma.user.findUnique({ where: { email } }));
    let isNew = false;
    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: profile.sub,
          ...(profile.picture && !user.avatarUrl ? { avatarUrl: profile.picture } : {}),
          ...gmail,
        },
      });
    } else {
      isNew = true;
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name?.trim() || email.split("@")[0],
          passwordHash: "",
          authProvider: "GOOGLE",
          googleId: profile.sub,
          avatarUrl: profile.picture ?? "",
          ...gmail,
        },
      });
      await onNewAccount(user, state.ref);
    }
    await completeLogin(user.id, "LOGIN_GOOGLE");

    if (needsConsent(Boolean(user.gmailRefreshToken))) return to("/api/auth/google?intent=connect&consent=1");
    return to(isNew ? "/profile?welcome=1" : state.next || "/dashboard");
  } catch (err) {
    console.error("[google callback]", err);
    return to(state.intent === "connect" ? "/settings?gmail=failed" : "/login?error=google-failed");
  }
}
