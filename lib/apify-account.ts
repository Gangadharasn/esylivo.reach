import "server-only";

const API_BASE = process.env.APIFY_API_BASE || "https://api.apify.com";

export type ApifyUsage = {
  usedUsd: number;
  limitUsd: number | null;
  cycleStart: Date | null;
  cycleEnd: Date | null;
  plan: string;
};

/** The app's Apify account: this billing cycle's usage and limit. Null if it can't be read. */
export async function apifyUsage(): Promise<{ ok: true; usage: ApifyUsage } | { ok: false; error: string }> {
  const token = process.env.APIFY_TOKEN;
  if (!token) return { ok: false, error: "APIFY_TOKEN is not set." };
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
