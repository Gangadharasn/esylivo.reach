import { NextResponse, type NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { autoSearchDue, claimSearch, fillJobLevels, runSearch } from "@/lib/search";
import { pruneCache } from "@/lib/search-cache";

export const maxDuration = 300;

// Users searched per cron run, side by side (oldest search first). Raise it with more Apify tokens.
const CRON_PARALLEL = Math.max(1, Number(process.env.CRON_PARALLEL) || 25);

// Keeps every user's results fresh even when they don't log in: runs the automatic
// search (and auto-apply) for users whose last search is due.
// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await prisma.user.findMany({ where: { autoSearch: true }, orderBy: { lastSearchAt: "asc" }, take: 500 });
  const due = users.filter((u) => autoSearchDue(u));
  // Searches mostly wait on Apify, so run them side by side: one at a time only ever
  // reached a user or two per cron run. Each one saves its jobs as each site finishes.
  const batch = due.slice(0, CRON_PARALLEL);
  const claimed = (await Promise.all(batch.map(async (u) => ((await claimSearch(u.id)) ? u.id : null)))).filter((id): id is string => Boolean(id));
  await Promise.allSettled(claimed.map((id) => runSearch(id)));
  const pruned = await pruneCache().catch(() => 0);
  // Older jobs get their experience / internship facts, so the stage filters apply to them too.
  const levelled = await fillJobLevels().catch(() => 0);
  return NextResponse.json({ ok: true, due: due.length, ran: claimed.length, left: Math.max(0, due.length - batch.length), pruned, levelled });
}
