import "server-only";

import { ApifyTokenError, runActor } from "@/lib/apify";

// The app can use several Apify accounts. APIFY_TOKENS="tok1,tok2,tok3,tok4" (and/or the
// single APIFY_TOKEN). Runs go to the first token that works; a token whose account rejects
// it, is out of credit, is over its usage limit or is rate-limited rests for a while and the
// same run is retried on the next token.

/** How long a failing token is skipped before it's tried first again. */
export const TOKEN_REST_MS = 30 * 60_000;

// token → time it may be tried first again. Per server instance; a fresh instance simply
// rediscovers a dead token on its first run.
const resting = new Map<string, number>();

/** All configured tokens, in order, without duplicates. */
export function apifyTokens(): string[] {
  const raw = `${process.env.APIFY_TOKENS ?? ""},${process.env.APIFY_TOKEN ?? ""}`;
  return [...new Set(raw.split(/[\s,]+/).filter(Boolean))];
}

export function apifyConfigured() {
  return apifyTokens().length > 0;
}

/** Last four characters only, for logs and the admin page. */
export function maskToken(token: string) {
  return `…${token.slice(-4)}`;
}

/**
 * Runs an actor, failing over across tokens. Healthy tokens are tried first (in order), then
 * resting ones as a last resort. Errors that aren't about the token (a timeout, a failed
 * actor run) are thrown straight away: another account wouldn't fix them.
 */
export async function runActorWithFailover(actor: string, input: unknown, now = () => Date.now()): Promise<unknown[]> {
  const tokens = apifyTokens();
  if (!tokens.length) throw new Error("No Apify token is set (APIFY_TOKENS).");
  const t = now();
  const healthy = tokens.filter((tok) => (resting.get(tok) ?? 0) <= t);
  const order = [...healthy, ...tokens.filter((tok) => !healthy.includes(tok))];

  let lastError: unknown;
  for (const token of order) {
    try {
      const items = await runActor(actor, token, input);
      resting.delete(token);
      return items;
    } catch (err) {
      if (!(err instanceof ApifyTokenError)) throw err;
      resting.set(token, now() + TOKEN_REST_MS);
      console.warn(`[apify] token ${maskToken(token)} unavailable: ${err.message} Trying the next one.`);
      lastError = err;
    }
  }
  throw lastError;
}

/** Tests only. */
export function resetTokenRest() {
  resting.clear();
}
