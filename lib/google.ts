import "server-only";

import MailComposer from "nodemailer/lib/mail-composer";

import { decrypt } from "@/lib/crypto";

// Google sign-in (OpenID Connect) and sending through the Gmail API.
// Setup: Google Cloud Console → APIs & Services → Credentials → OAuth client (Web), with the
// redirect URI  <APP_URL>/api/auth/google/callback, and enable the Gmail API.

export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const LOGIN_SCOPES = ["openid", "email", "profile"];

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export const redirectUri = () => `${appUrl()}/api/auth/google/callback`;

/** The Google consent page. `withGmail` also asks to send email; `consent` forces a new refresh token. */
export function googleAuthUrl({ state, withGmail, consent, loginHint }: { state: string; withGmail: boolean; consent: boolean; loginHint?: string }) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: [...LOGIN_SCOPES, ...(withGmail ? [GMAIL_SEND_SCOPE] : [])].join(" "),
    state,
    include_granted_scopes: "true",
    access_type: withGmail ? "offline" : "online",
    prompt: consent ? "consent" : "select_account",
    ...(loginHint ? { login_hint: loginHint } : {}),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

type TokenResponse = { access_token: string; refresh_token?: string; scope?: string; expires_in: number; id_token?: string };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...body }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Google token request failed: ${data.error ?? res.status}`) as Error & { code?: string };
    err.code = data.error;
    throw err;
  }
  return data as TokenResponse;
}

export const exchangeCode = (code: string) => tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });

export type GoogleProfile = { sub: string; email: string; email_verified: boolean; name?: string; picture?: string };

export async function googleProfile(accessToken: string): Promise<GoogleProfile> {
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google profile request failed (${res.status})`);
  return res.json();
}

/** Revokes a stored refresh token (on disconnect). Best effort. */
export async function revokeToken(token: string) {
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST", signal: AbortSignal.timeout(10_000) });
  } catch {
    // ignore
  }
}

export type MailInput = {
  fromName: string;
  fromEmail: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

/** Sends an email from the user's own Gmail with the Gmail API. Throws with a friendly message. */
export async function sendWithGmail(encryptedRefreshToken: string, mail: MailInput) {
  const refreshToken = decrypt(encryptedRefreshToken);
  if (!refreshToken) throw new GmailError("Reconnect Gmail in Settings to keep sending.", "reconnect");

  let accessToken: string;
  try {
    accessToken = (await tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" })).access_token;
  } catch (err) {
    if ((err as { code?: string }).code === "invalid_grant") {
      throw new GmailError("Gmail access was removed or expired. Reconnect Gmail in Settings.", "reconnect");
    }
    throw err;
  }

  const raw = await new MailComposer({
    from: { name: mail.fromName, address: mail.fromEmail },
    to: mail.to,
    replyTo: mail.replyTo,
    subject: mail.subject,
    text: mail.text,
    attachments: mail.attachments,
  })
    .compile()
    .build();

  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: raw.toString("base64url") }),
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    if (res.status === 401 || res.status === 403) {
      throw new GmailError("Gmail didn't allow sending. Reconnect Gmail in Settings and tick “Send email on your behalf”.", "reconnect");
    }
    if (res.status === 429) throw new GmailError("Gmail's sending limit was reached. Try again later.", "limit");
    throw new GmailError(`Gmail couldn't send this email (${res.status}). ${body.slice(0, 120)}`, "other");
  }
}

export class GmailError extends Error {
  constructor(
    message: string,
    public kind: "reconnect" | "limit" | "other",
  ) {
    super(message);
  }
}
