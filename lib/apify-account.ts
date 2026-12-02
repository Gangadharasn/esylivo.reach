import "server-only";

import { apifyTokens, maskToken } from "@/lib/apify-tokens";

const API_BASE = process.env.APIFY_API_BASE || "https://api.apify.com";

export type ApifyUsage = {
  /** Apify's user ID for the account, and its username. */
  accountId: string;
  username: string;
  usedUsd: number;
  limitUsd: number | null;
  cycleStart: Date | null;
  cycleEnd: Date | null;
  plan: string;
};

export type ApifyUsageResult = { ok: true; usage: ApifyUsage } | { ok: false; error: string };

export type ApifyAccount = { position: number; tokenHint: string; result: ApifyUsageResult };

/** Every configured Apify account (APIFY_TOKENS), in rotation order, with its usage. */
export async function apifyAccounts(): Promise<ApifyAccount[]> {
  return Promise.all(apifyTokens().map(async (token, i) => ({ position: i + 1, tokenHint: maskToken(token), result: await apifyUsage(token) })));
}

export type ApifyTotals = {
  tokens: number;
  /** Tokens whose account could be read. */
  working: number;
  usedUsd: number;
  /** Sum of the monthly limits of accounts that have one. */
  limitUsd: number;
  /** What's left across accounts with a limit (each counted down to $0, never below). */
  leftUsd: number;
  /** Accounts with no monthly limit set: their spend isn't capped. */
  unlimited: number;
};

/** Totals across all accounts, for the admin summary. */
export function apifyTotals(accounts: ApifyAccount[]): ApifyTotals {
  const t: ApifyTotals = { tokens: accounts.length, working: 0, usedUsd: 0, limitUsd: 0, leftUsd: 0, unlimited: 0 };
  for (const { result } of accounts) {
    if (!result.ok) continue;
    const u = result.usage;
    t.working++;
    t.usedUsd += u.usedUsd;
    if (u.limitUsd === null) t.unlimited++;
    else {
      t.limitUsd += u.limitUsd;
      t.leftUsd += Math.max(0, u.limitUsd - u.usedUsd);
    }
  }
  return t;
}

/** One Apify account: this billing cycle's usage and limit. */
export async function apifyUsage(token: string): Promise<ApifyUsageResult> {
  const get = async (path: string) => {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Apify ${path} returned ${res.status}`);
    return ((await res.json()) as { data?: Record<string, unknown> }).data ?? {};
  };
  try {
    const [limits, me] = await Promise.all([get("/v2/users/me/limits"), get("/v2/users/me").catch(() => ({}) as Record<string, unknown>)]);
    const current = (limits.current ?? {}) as { monthlyUsageUsd?: number };
    const max = (limits.limits ?? {}) as { maxMonthlyUsageUsd?: number };
    const cycle = (limits.monthlyUsageCycle ?? {}) as { startAt?: string; endAt?: string };
    const plan = (me.plan ?? {}) as { id?: string; description?: string };
    return {
      ok: true,
      usage: {
        accountId: String(me.id ?? ""),
        username: String(me.username ?? ""),
        usedUsd: Number(current.monthlyUsageUsd ?? 0),
        limitUsd: typeof max.maxMonthlyUsageUsd === "number" ? max.maxMonthlyUsageUsd : null,
        cycleStart: cycle.startAt ? new Date(cycle.startAt) : null,
        cycleEnd: cycle.endAt ? new Date(cycle.endAt) : null,
        plan: String(plan.description || plan.id || ""),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Couldn't reach Apify." };
  }
}
