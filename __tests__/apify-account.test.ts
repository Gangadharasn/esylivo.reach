import { describe, expect, it } from "vitest";

import { apifyTotals, type ApifyAccount, type ApifyUsage } from "@/lib/apify-account";

const usage = (usedUsd: number, limitUsd: number | null): ApifyUsage => ({
  accountId: "id",
  username: "user",
  usedUsd,
  limitUsd,
  cycleStart: null,
  cycleEnd: null,
  plan: "FREE",
});
const ok = (position: number, used: number, limit: number | null): ApifyAccount => ({ position, tokenHint: "…abcd", result: { ok: true, usage: usage(used, limit) } });

describe("Apify account totals", () => {
  it("adds up usage, limits and what's left across accounts", () => {
    const t = apifyTotals([ok(1, 4, 5), ok(2, 1.5, 5), ok(3, 7, 5)]);
    expect(t).toMatchObject({ tokens: 3, working: 3, limitUsd: 15, unlimited: 0 });
    expect(t.usedUsd).toBeCloseTo(12.5);
    // Account 3 went over its limit: it counts as $0 left, not -$2.
    expect(t.leftUsd).toBeCloseTo(1 + 3.5);
  });

  it("counts failing tokens and accounts with no limit separately", () => {
    const t = apifyTotals([ok(1, 2, null), { position: 2, tokenHint: "…wxyz", result: { ok: false, error: "Apify returned 401" } }, ok(3, 1, 5)]);
    expect(t).toMatchObject({ tokens: 3, working: 2, usedUsd: 3, limitUsd: 5, leftUsd: 4, unlimited: 1 });
  });
});
