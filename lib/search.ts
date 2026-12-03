import "server-only";

import type { ParsedPost } from "@/lib/apify";
import { apifyConfigured } from "@/lib/apify-tokens";
import { jobLevel } from "@/lib/career";
import { chargeSearch } from "@/lib/credits";
import { autoSend } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { splitList } from "@/lib/profile";
import { affordablePerKeyword, formatCredits, maxSearchCostMicros, toMicros } from "@/lib/pricing";
import { searchKeywords } from "@/lib/queries";
import { CACHED_CHARGE_PCT, fetchKeyword } from "@/lib/search-cache";
import { matchJob } from "@/lib/skills";
import { parseSources, SOURCES, sourceLabel } from "@/lib/sources";
import { timeAgo } from "@/lib/utils";

export { searchKeywords };

type User = NonNullable<Awaited<ReturnType<typeof prisma.user.findUnique>>>;

/** How often the automatic search runs per user (on login/page visits and from the cron). */
export const AUTO_SEARCH_HOURS = 12;
// A search still marked "running" after this long is treated as crashed.
const STALE_RUN_MS = 10 * 60 * 1000;

/** The app's own Apify tokens (APIFY_TOKENS). Server-side only; users never see or configure them. */
export function searchAvailable() {
  return apifyConfigured();
}

/** Runs `fn` over `items`, at most `size` at a time (keeps the DB connection pool from flooding). */
export async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

/**
 * Saves posts, keeping the status (applied, skipped, saved) of ones already seen.
 * Returns ids of posts that were new. One lookup for all posts and one insert for the new
 * ones, instead of two queries per post.
 */
export async function savePosts(userId: string, posts: ParsedPost[]) {
  if (!posts.length) return [];
  const unique = [...new Map(posts.map((p) => [p.externalId, p])).values()];
  const externalIds = unique.map((p) => p.externalId);
  const existing = await prisma.jobPost.findMany({ where: { userId, externalId: { in: externalIds } }, select: { id: true, externalId: true } });
  const known = new Map(existing.map((e) => [e.externalId, e.id]));
  const fresh = unique.filter((p) => !known.has(p.externalId));

  if (fresh.length) {
    try {
      await prisma.jobPost.createMany({ data: fresh.map((p) => ({ ...p, userId })) });
    } catch {
      // A duplicate slipped in between the lookup and the insert: fall back to one by one.
      await inBatches(fresh, 10, (p) => prisma.jobPost.create({ data: { ...p, userId } }).catch(() => null));
    }
  }
  // Refresh listing details (title, salary, match) without touching the user's status.
  await inBatches(
    unique.filter((p) => known.has(p.externalId)),
    10,
    (p) => prisma.jobPost.update({ where: { id: known.get(p.externalId)! }, data: { ...p } }).catch(() => null),
  );
  if (!fresh.length) return [];
  const created = await prisma.jobPost.findMany({
    where: { userId, externalId: { in: fresh.map((p) => p.externalId) } },
    select: { id: true },
  });
  return created.map((c) => c.id);
}

const OUT_OF_CREDITS = "You're out of credits. Upgrade to Pro to keep finding jobs.";

/** How many results per keyword the user's balance pays for (0 = can't afford a search). */
export function affordableResults(user: User) {
  const pricings = parseSources(user.jobSources).map((k) => SOURCES[k].pricing);
  return affordablePerKeyword(user.creditMicros, pricings, searchKeywords(user).length, user.postsPerQuery);
}

/** Worst-case credit cost of the user's search settings, for showing before they search. */
export function searchCostEstimate(user: Pick<User, "jobSources" | "jobKeywords" | "headline" | "skills" | "postsPerQuery">) {
  const pricings = parseSources(user.jobSources).map((k) => SOURCES[k].pricing);
  return maxSearchCostMicros(pricings, Math.max(1, searchKeywords(user).length), user.postsPerQuery);
}

export function autoSearchDue(user: User, now = new Date()) {
  if (!user.autoSearch || !searchAvailable() || !searchKeywords(user).length || !parseSources(user.jobSources).length) return false;
  if (!affordableResults(user)) return false;
  if (user.searchStatus === "running" && user.searchStartedAt && now.getTime() - user.searchStartedAt.getTime() < STALE_RUN_MS) return false;
  return !user.lastSearchAt || now.getTime() - user.lastSearchAt.getTime() >= AUTO_SEARCH_HOURS * 3600_000;
}

/**
 * Marks the user's search as running. Returns false if another search is already
 * in progress, so page loads, the cron and the button never run two at once.
 */
export async function claimSearch(userId: string) {
  const now = new Date();
  const { count } = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [{ searchStatus: { not: "running" } }, { searchStartedAt: null }, { searchStartedAt: { lt: new Date(now.getTime() - STALE_RUN_MS) } }],
    },
    data: { searchStatus: "running", searchStartedAt: now, searchError: "" },
  });
  return count === 1;
}

/** Runs a claimed search to completion, then auto-applies if the user turned that on. */
export async function runSearch(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  try {
    const keywords = searchKeywords(user);
    if (!keywords.length) throw new Error("Add job keywords or a headline and skills to your profile so we know what to search for.");
    const sources = parseSources(user.jobSources);
    if (!sources.length) throw new Error("Choose at least one job site to search.");
    if (!searchAvailable()) throw new Error("Job search is temporarily unavailable. Please try again later.");
    // Fewer results per keyword when the balance is low, so a search never costs more than the user has.
    const perKeyword = affordableResults(user);
    if (!perKeyword) throw new Error(OUT_OF_CREDITS);

    // All job sites at once; one site failing doesn't lose the others' results.
    const prefs = { keywords, location: user.jobLocation, postedLimit: user.postedLimit, perKeyword, jobsOnly: user.jobsOnly, stage: user.careerStage };
    const skills = splitList(user.skills);
    // Each site's jobs are saved the moment that site finishes, so they show up on the
    // Jobs page while slower sites are still running, and are kept even if a slow site
    // makes the whole run time out. Saves run one after another (never overlapping).
    const newIds: string[] = [];
    let saving: Promise<unknown> = Promise.resolve();
    const saveNow = (posts: ParsedPost[]) => {
      saving = saving.then(async () => newIds.push(...(await savePosts(user.id, posts)))).catch((err) => console.error("[search] save failed", userId, err));
      return saving;
    };
    // Every site, and every keyword on it, at once. Each keyword comes from the shared
    // cache when anyone searched it recently, otherwise from a live Apify run.
    // A site counts as failed only if all its keywords failed.
    const results = await Promise.allSettled(
      sources.map(async (key) => {
        const runs = await Promise.allSettled(keywords.map((k) => fetchKeyword(key, k, prefs)));
        const ok = runs.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
        if (!ok.length) throw (runs[0] as PromiseRejectedResult).reason;
        const items = ok.flatMap((r) => r.items);
        // Everything is kept; lists hide what doesn't suit the user's stage (lib/career.ts), so
        // switching between student, fresher and experienced shows the right jobs straight away.
        const posts = SOURCES[key].parse(items, skills);
        await saveNow(posts);
        return {
          posts,
          live: ok.filter((r) => !r.cached).length,
          cached: ok.filter((r) => r.cached).length,
          apifyUsd: ok.reduce((s, r) => s + r.apifyUsd, 0) + (runs.length - ok.length) * SOURCES[key].pricing.perRun,
          // Users pay the live price for live results and CACHED_CHARGE_PCT of it for cached ones.
          billableUsd: ok.reduce((s, r) => s + (r.cached ? (r.equivalentUsd * CACHED_CHARGE_PCT) / 100 : r.apifyUsd), 0),
          savedUsd: ok.reduce((s, r) => s + (r.cached ? r.equivalentUsd : 0), 0),
        };
      }),
    );
    const failed = sources.filter((_, i) => results[i].status === "rejected");
    results.forEach((r, i) => r.status === "rejected" && console.error(`[search] ${sources[i]} failed for`, userId, r.reason));

    const done = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const sum = (f: (r: (typeof done)[number]) => number) => done.reduce((s, r) => s + f(r), 0);
    // Failed runs still cost their start fee.
    const apifyUsd = sum((r) => r.apifyUsd) + failed.reduce((s, k) => s + SOURCES[k].pricing.perRun * keywords.length, 0);
    const billableUsd = sum((r) => r.billableUsd) + failed.reduce((s, k) => s + SOURCES[k].pricing.perRun * keywords.length, 0);
    // Results from different keywords can overlap; keep each job once.
    const posts = [...new Map(done.flatMap((r) => r.posts).map((p) => [p.externalId, p])).values()];
    const charged = await chargeSearch(
      user.id,
      apifyUsd,
      `Job search on ${sources.map(sourceLabel).join(", ")}: ${posts.length} jobs (${keywords.join(", ")})`,
      billableUsd,
    );
    await prisma.searchLog.create({
      data: {
        userId: user.id,
        sources: sources.join(","),
        keywords: keywords.join(", "),
        results: posts.length,
        liveRuns: sum((r) => r.live),
        cachedRuns: sum((r) => r.cached),
        apifyCostMicros: toMicros(apifyUsd),
        savedMicros: toMicros(sum((r) => r.savedUsd)),
        chargedMicros: charged,
        error: failed.length ? `Failed: ${failed.join(", ")}` : "",
      },
    });
    console.log(`[search] ${userId}: ${posts.length} jobs, Apify ~$${apifyUsd.toFixed(3)}, charged ${formatCredits(charged)}, cached runs ${sum((r) => r.cached)}`);
    if (failed.length === sources.length) throw (results[0] as PromiseRejectedResult).reason;

    await saving;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        searchStatus: "idle",
        searchError: failed.length ? `${failed.map(sourceLabel).join(", ")} couldn't be searched this time; showing results from the other sites.` : "",
        lastSearchAt: new Date(),
        lastSearchFound: posts.length,
        lastSearchNew: newIds.length,
      },
    });
    if (user.autoSend && newIds.length) await autoSend(user, newIds);
  } catch (err) {
    console.error("[search] failed for", userId, err);
    const message = err instanceof Error ? err.message : "Search failed.";
    await prisma.user.update({
      where: { id: userId },
      // Count a failed run as a search so the next automatic retry waits a full interval.
      data: { searchStatus: "error", searchError: friendly(message), lastSearchAt: new Date() },
    });
  }
}

// Provider errors (Apify token or account credit) are the app's problem, not the user's.
function friendly(message: string) {
  return /apify/i.test(message) ? "Job search is temporarily unavailable. Please try again later." : message;
}

/** Props for the <SearchStatus> banner. */
export function searchStatusProps(user: User, now = new Date()) {
  const next = user.lastSearchAt ? user.lastSearchAt.getTime() + AUTO_SEARCH_HOURS * 3600_000 - now.getTime() : null;
  return {
    // A due search is being started by the layout during this same request.
    status: autoSearchDue(user, now) ? "running" : user.searchStatus,
    error: user.searchError,
    lastSearch: user.lastSearchAt ? timeAgo(user.lastSearchAt, now) : null,
    found: user.lastSearchFound,
    added: user.lastSearchNew,
    queries: searchKeywords(user),
    sources: parseSources(user.jobSources).map(sourceLabel),
    autoSearch: user.autoSearch,
    credits: formatCredits(user.creditMicros),
    outOfCredits: !affordableResults(user),
    nextIn: next === null ? null : next <= 0 ? "on your next visit" : `in about ${Math.max(1, Math.round(next / 3600_000))}h`,
  };
}

/** Recomputes match scores after the user's skills change. */
export async function rescorePosts(userId: string, skills: string[]) {
  const posts = await prisma.jobPost.findMany({ where: { userId }, select: { id: true, content: true, matchScore: true, matchedSkills: true }, take: 3000 });
  // Only write the posts whose score actually changed, several at a time.
  const changed = posts.flatMap((p) => {
    const { score, matched } = matchJob(p.content, skills);
    const matchedSkills = matched.join(",");
    return score === p.matchScore && matchedSkills === p.matchedSkills ? [] : [{ id: p.id, matchScore: score, matchedSkills }];
  });
  await inBatches(changed, 20, ({ id, ...data }) => prisma.jobPost.update({ where: { id }, data }));
}

/**
 * Fills in "years asked for" and "internship" on jobs saved before those fields existed, so the
 * stage filters work on them too. Run by the cron; cheap when there is nothing left to do.
 */
export async function fillJobLevels(limit = 2000) {
  const posts = await prisma.jobPost.findMany({
    where: { OR: [{ minYears: { isSet: false } }, { internship: { isSet: false } }] },
    select: { id: true, jobTitle: true, experience: true, content: true },
    take: limit,
  });
  await inBatches(posts, 20, (p) => prisma.jobPost.update({ where: { id: p.id }, data: jobLevel(p) }));
  return posts.length;
}
