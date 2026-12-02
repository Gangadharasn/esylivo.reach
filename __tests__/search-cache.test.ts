import { beforeEach, describe, expect, it, vi } from "vitest";

// In-memory stand-ins for the SearchCache collection and the Apify call.
const rows = new Map<string, Record<string, unknown> & { id: string; key: string }>();
const runActor = vi.fn(async () => [{ jobId: "1", title: "React Developer" }, { jobId: "2", title: "Node Developer" }]);

process.env.APIFY_TOKENS = "test-token";
vi.mock("@/lib/apify", async (orig) => ({ ...(await orig<typeof import("@/lib/apify")>()), runActor }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchCache: {
      findFirst: async ({ where }: { where: { key: string; fetchedAt: { gte: Date }; requested: { gte: number } } }) => {
        const r = rows.get(where.key);
        return r && (r.fetchedAt as Date) >= where.fetchedAt.gte && (r.requested as number) >= where.requested.gte ? r : null;
      },
      upsert: async ({ where, create }: { where: { key: string }; create: Record<string, unknown> }) => {
        rows.set(where.key, { ...create, id: where.key, key: where.key, hits: 0, savedMicros: 0 });
      },
      update: async ({ where, data }: { where: { id: string }; data: { hits: { increment: number } } }) => {
        const r = rows.get(where.id)!;
        r.hits = (r.hits as number) + data.hits.increment;
      },
    },
  },
}));

const { cacheKey, fetchKeyword } = await import("@/lib/search-cache");

const prefs = { keywords: ["React Developer"], location: "Bengaluru", postedLimit: "week", perKeyword: 15, jobsOnly: false };

describe("shared search cache", () => {
  beforeEach(() => {
    rows.clear();
    runActor.mockClear();
  });

  it("reuses one user's results for the next user searching the same thing", async () => {
    const first = await fetchKeyword("NAUKRI", "React Developer", prefs);
    const second = await fetchKeyword("NAUKRI", "  react   developer ", { ...prefs, location: "bengaluru" });
    expect(runActor).toHaveBeenCalledTimes(1);
    expect(first.cached).toBe(false);
    expect(first.apifyUsd).toBeGreaterThan(0);
    expect(second.cached).toBe(true);
    expect(second.apifyUsd).toBe(0);
    expect(second.equivalentUsd).toBeCloseTo(first.apifyUsd);
    expect(second.items).toHaveLength(2);
  });

  it("fetches again when the site, window or requested size differs", async () => {
    await fetchKeyword("NAUKRI", "React Developer", prefs);
    await fetchKeyword("INDEED", "React Developer", prefs);
    await fetchKeyword("NAUKRI", "React Developer", { ...prefs, postedLimit: "24h" });
    await fetchKeyword("NAUKRI", "React Developer", { ...prefs, perKeyword: 30 });
    expect(runActor).toHaveBeenCalledTimes(4);
  });

  it("normalises keys so spacing and case don't split the cache", () => {
    expect(cacheKey("LINKEDIN", " React  Developer", { location: "Pune ", postedLimit: "week", jobsOnly: true })).toBe(
      cacheKey("LINKEDIN", "react developer", { location: "pune", postedLimit: "week", jobsOnly: true }),
    );
  });
});
