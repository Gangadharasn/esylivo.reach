import "server-only";

/** Short-lived cookie holding the signed Google sign-in state (nonce, intent, referral, next). */
export const OAUTH_COOKIE = "jh_oauth";

export function stateKey() {
  return new TextEncoder().encode(`google-oauth:${process.env.SESSION_SECRET}`);
}
