import "server-only";

import { runActorWithFailover } from "@/lib/apify-tokens";
import { careerStage } from "@/lib/career";
import { apifyCost, toMicros } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { SOURCES, type SearchPrefs, type SourceKey } from "@/lib/sources";

// Shared, cross-user cache of raw Apify results. If anyone searched the same site for the
// same keyword, location and "posted within" window in the last CACHE_HOURS, everyone
// reuses those results instead of paying Apify again.

/** How long fetched results are reused. Matches the 12-hour automatic search interval. */
export const CACHE_HOURS = Number(process.env.SEARCH_CACHE_HOURS) > 0 ? Number(process.env.SEARCH_CACHE_HOURS) : 12;

/**
 * Share of the normal price a user pays for results served from the cache (0-100).
 * 100 = same price as a live search (the saving is margin); 0 = cached results are free.
 */
export const CACHED_CHARGE_PCT = Math.min(100, Math.max(0, Number(process.env.CACHED_SEARCH_CHARGE_PCT ?? 100) || 0));

const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");

export function cacheKey(source: SourceKey, keyword: string, prefs: Pick<SearchPrefs, "location" | "postedLimit" | "jobsOnly" | "stage">) {
  // jobsOnly only changes LinkedIn's query; the career stage only Internshala's (internships, fresher jobs or jobs).
  const variant = source === "LINKEDIN" && prefs.jobsOnly ? "jobs" : source === "INTERNSHALA" ? careerStage(prefs.stage) : "";
  return [source, norm(keyword), norm(prefs.location), prefs.postedLimit, variant].join("|");
}

export type KeywordResult = {
  items: unknown[];
  cached: boolean;
  /** What Apify actually charged for this keyword (0 when cached). */
  apifyUsd: number;
  /** What a live run would have cost: the basis for the user's charge. */
  equivalentUsd: number;
};

/** Raw results for one keyword on one site: from the shared cache when fresh, otherwise from Apify. */
export async function fetchKeyword(source: SourceKey, keyword: string, prefs: SearchPrefs): Promise<KeywordResult> {
  const def = SOURCES[source];
  const key = cacheKey(source, keyword, prefs);
  const since = new Date(Date.now() - CACHE_HOURS * 3600_000);

  const hit = await prisma.searchCache.findFirst({ where: { key, fetchedAt: { gte: since }, requested: { gte: prefs.perKeyword } } });
  if (hit) {
    let items: unknown[] = [];
    try {
      items = (JSON.parse(hit.items) as unknown[]).slice(0, prefs.perKeyword);
    } catch {
      items = [];
    }
    const equivalentUsd = apifyCost(def.pricing, items.length);
    await prisma.searchCache.update({
      where: { id: hit.id },
      data: { hits: { increment: 1 }, savedMicros: { increment: toMicros(equivalentUsd) } },
    });
    return { items, cached: true, apifyUsd: 0, equivalentUsd };
  }

  const items = await runActorWithFailover(def.actor, def.input({ ...prefs, keywords: [keyword] }));
  const apifyUsd = apifyCost(def.pricing, items.length);
  const data = {
    source,
    keyword: norm(keyword),
    location: norm(prefs.location),
    postedLimit: prefs.postedLimit,
    requested: prefs.perKeyword,
    items: JSON.stringify(items),
    itemCount: items.length,
    apifyCostMicros: toMicros(apifyUsd),
    fetchedAt: new Date(),
  };
  try {
    await prisma.searchCache.upsert({ where: { key }, create: { key, ...data }, update: { ...data, hits: 0, savedMicros: 0 } });
  } catch (err) {
    // Caching is an optimisation; never fail a search because of it.
    console.error("[search-cache] couldn't save", key, err);
  }
  return { items, cached: false, apifyUsd, equivalentUsd: apifyUsd };
}

/** Removes cache rows too old to be reused, so the collection stays small. */
export async function pruneCache() {
  const { count } = await prisma.searchCache.deleteMany({ where: { fetchedAt: { lt: new Date(Date.now() - 2 * CACHE_HOURS * 3600_000) } } });
  return count;
}
