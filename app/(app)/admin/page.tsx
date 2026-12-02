import { Activity, AlertTriangle, Database, DollarSign, Search, ShieldCheck, TrendingUp, Users, Zap } from "lucide-react";
import type { Metadata } from "next";

import { Avatar } from "@/components/badges";
import { Card, CardHeader, Input, PageHeader } from "@/components/ui";
import { adminEmails, requireAdmin } from "@/lib/admin";
import { apifyAccounts, apifyTotals, type ApifyAccount } from "@/lib/apify-account";
import { formatCredits } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { CACHE_HOURS, CACHED_CHARGE_PCT } from "@/lib/search-cache";
import { cn, timeAgo } from "@/lib/utils";

import { DeleteUserButton } from "./delete-user";
import { TestModeCard } from "./test-mode";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const usd = (micros: number) => formatCredits(micros);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const admin = await requireAdmin();
  const { q = "", sort = "joined" } = await searchParams;
  const query = q.trim();
  const admins = new Set(adminEmails());
  const now = Date.now();

  const [apifyAccountList, users, txGroups, searchGroups, referralCounts, recentSearches, cache] = await Promise.all([
    apifyAccounts(),
    prisma.user.findMany({
      where: query
        ? { OR: [{ email: { contains: query, mode: "insensitive" } }, { name: { contains: query, mode: "insensitive" } }] }
        : {},
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
        authProvider: true,
        lastLoginAt: true,
        lastLoginVia: true,
        loginCount: true,
        plan: true,
        planStatus: true,
        creditMicros: true,
        gmailEmail: true,
        referredById: true,
        lastSearchAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
    prisma.creditTransaction.groupBy({ by: ["userId", "kind"], _sum: { amountMicros: true, apifyCostMicros: true } }),
    prisma.searchLog.groupBy({
      by: ["userId"],
      _count: { _all: true },
      _sum: { apifyCostMicros: true, savedMicros: true, chargedMicros: true, liveRuns: true, cachedRuns: true },
    }),
    prisma.user.groupBy({ by: ["referredById"], where: { referredById: { not: null } }, _count: { _all: true } }),
    prisma.searchLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { user: { select: { name: true, email: true } } } }),
    prisma.searchCache.aggregate({ _count: { _all: true }, _sum: { hits: true, savedMicros: true, apifyCostMicros: true } }),
  ]);

  // ---- per-user money ----
  const money = new Map<string, { paid: number; spent: number; apify: number; referral: number }>();
  const slot = (id: string) => money.get(id) ?? (money.set(id, { paid: 0, spent: 0, apify: 0, referral: 0 }), money.get(id)!);
  for (const g of txGroups) {
    const m = slot(g.userId);
    const amount = g._sum.amountMicros ?? 0;
    if (g.kind === "SUBSCRIPTION") m.paid += amount;
    if (g.kind === "SEARCH") {
      m.spent += -amount;
      m.apify += g._sum.apifyCostMicros ?? 0;
    }
    if (g.kind === "REFERRAL") m.referral += amount;
  }
  const searches = new Map(searchGroups.map((g) => [g.userId, g]));
  const referrals = new Map(referralCounts.map((g) => [g.referredById!, g._count._all]));
  const emailById = new Map(users.map((u) => [u.id, u.email]));

  const total = (f: (m: { paid: number; spent: number; apify: number; referral: number }) => number) => [...money.values()].reduce((s, m) => s + f(m), 0);
  const revenue = total((m) => m.paid);
  const creditSpent = total((m) => m.spent);
  const apifyCost = total((m) => m.apify);
  const referralPaid = total((m) => m.referral);
  const saved = searchGroups.reduce((s, g) => s + (g._sum.savedMicros ?? 0), 0);
  const liveRuns = searchGroups.reduce((s, g) => s + (g._sum.liveRuns ?? 0), 0);
  const cachedRuns = searchGroups.reduce((s, g) => s + (g._sum.cachedRuns ?? 0), 0);

  const allUsers = query ? await prisma.user.count() : users.length;
  const since = (days: number) => users.filter((u) => u.lastLoginAt && now - u.lastLoginAt.getTime() < days * DAY).length;
  const newUsers = users.filter((u) => now - u.createdAt.getTime() < 7 * DAY).length;
  const pro = users.filter((u) => u.plan === "PRO").length;
  const viaGoogle = users.filter((u) => u.authProvider === "GOOGLE").length;

  const rows = users
    .map((u) => {
      const m = money.get(u.id) ?? { paid: 0, spent: 0, apify: 0, referral: 0 };
      const s = searches.get(u.id);
      return { ...u, ...m, searches: s?._count._all ?? 0, cachedRuns: s?._sum.cachedRuns ?? 0, liveRuns: s?._sum.liveRuns ?? 0, invited: referrals.get(u.id) ?? 0 };
    })
    .sort((a, b) => {
      switch (sort) {
        case "login":
          return (b.lastLoginAt?.getTime() ?? 0) - (a.lastLoginAt?.getTime() ?? 0);
        case "apify":
          return b.apify - a.apify;
        case "paid":
          return b.paid - a.paid;
        case "spent":
          return b.spent - a.spent;
        default:
          return b.createdAt.getTime() - a.createdAt.getTime();
      }
    });

  return (
    <>
      <PageHeader
        title="Admin"
        description="Users, sign-ins, money in and Apify spend. Only visible to admin accounts."
        action={
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck className="size-4" /> Admin
          </span>
        }
      />

      <TestModeCard on={admin.testMode} email={admin.email} />

      {/* Apify accounts (searches rotate across them; see lib/apify-tokens.ts) */}
      <ApifyAccountsCard accounts={apifyAccountList} />

      {/* Money */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Kpi icon={DollarSign} tone="emerald" label="Paid by users" value={usd(revenue)} hint="Pro payments (credit granted)" />
        <Kpi icon={TrendingUp} tone="violet" label="Credit spent on searches" value={usd(creditSpent)} hint="What users were charged" />
        <Kpi icon={Zap} tone="amber" label="Apify cost (searches)" value={usd(apifyCost)} hint={`${liveRuns} live runs`} />
        <Kpi
          icon={Activity}
          tone={creditSpent - apifyCost >= 0 ? "emerald" : "red"}
          label="Search margin"
          value={usd(creditSpent - apifyCost)}
          hint={creditSpent ? `${pct(creditSpent - apifyCost, creditSpent)} of credit spent` : "No searches yet"}
        />
        <Kpi icon={Database} tone="sky" label="Saved by cache" value={usd(saved)} hint={`${cachedRuns} cached runs · ${pct(cachedRuns, cachedRuns + liveRuns)} hit rate`} />
      </div>

      {/* Users */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        <Mini label="Users" value={allUsers} />
        <Mini label="New (7 days)" value={newUsers} />
        <Mini label="Active today" value={since(1)} />
        <Mini label="Active (7 days)" value={since(7)} />
        <Mini label="Pro" value={pro} />
        <Mini label="Google sign-up" value={`${viaGoogle} · ${pct(viaGoogle, users.length)}`} />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="All users"
          description={`${rows.length}${query ? ` matching “${query}”` : ""} · referral rewards paid ${usd(referralPaid)}`}
        />
        <form className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input name="q" defaultValue={query} placeholder="Search name or email" className="pl-9" />
          </div>
          <select name="sort" defaultValue={sort} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
            <option value="joined">Newest first</option>
            <option value="login">Last login</option>
            <option value="paid">Paid most</option>
            <option value="spent">Credit spent</option>
            <option value="apify">Apify cost</option>
          </select>
          <button className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">Apply</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold">Last login</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 text-right font-semibold">Balance</th>
                <th className="px-4 py-3 text-right font-semibold">Paid</th>
                <th className="px-4 py-3 text-right font-semibold">Credit spent</th>
                <th className="px-4 py-3 text-right font-semibold">Apify cost</th>
                <th className="px-4 py-3 font-semibold">Searches</th>
                <th className="px-4 py-3 font-semibold">Referrals</th>
                <th className="px-4 py-3 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} src={u.avatarUrl || undefined} size={32} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{u.name}</p>
                        <p className="truncate text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {u.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                    <span className={cn("ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold", u.authProvider === "GOOGLE" ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-600")}>
                      {u.authProvider === "GOOGLE" ? "Google" : "Email"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {u.lastLoginAt ? (
                      <>
                        <p className="text-slate-800">{timeAgo(u.lastLoginAt)}</p>
                        <p className="text-xs text-slate-500">
                          {u.lastLoginVia === "LOGIN_GOOGLE" ? "via Google" : u.lastLoginVia === "LOGIN_PASSWORD" ? "via password" : ""} · {u.loginCount} logins
                        </p>
                      </>
                    ) : (
                      <span className="text-slate-400">Not tracked yet</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", u.plan === "PRO" ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-600")}>
                      {u.plan === "PRO" ? `Pro${u.planStatus && u.planStatus !== "active" ? ` · ${u.planStatus}` : ""}` : "Free"}
                    </span>
                    {u.gmailEmail ? <p className="mt-1 text-[11px] text-emerald-600">Gmail connected</p> : null}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-800">{usd(u.creditMicros)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">{u.paid ? usd(u.paid) : "–"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-800">{u.spent ? usd(u.spent) : "–"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-amber-700">{u.apify ? usd(u.apify) : "–"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {u.searches}
                    {u.cachedRuns ? <span className="ml-1 text-xs text-sky-600">({pct(u.cachedRuns, u.cachedRuns + u.liveRuns)} cached)</span> : null}
                    {u.lastSearchAt ? <p className="text-xs text-slate-400">last {timeAgo(u.lastSearchAt)}</p> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {u.invited ? <p className="font-semibold text-slate-800">Invited {u.invited}</p> : null}
                    {u.referral ? <p className="text-emerald-700">Earned {usd(u.referral)}</p> : null}
                    {u.referredById ? <p className="text-slate-400">by {emailById.get(u.referredById) ?? "another user"}</p> : null}
                    {!u.invited && !u.referredById ? "–" : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id === admin.id || admins.has(u.email.toLowerCase()) ? (
                      <span className="text-xs text-slate-400">Admin</span>
                    ) : (
                      <DeleteUserButton userId={u.id} email={u.email} name={u.name} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Recent searches" description="Live Apify runs vs. results reused from the shared cache" />
          {recentSearches.length ? (
            <ul className="divide-y divide-slate-100">
              {recentSearches.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{s.keywords || "–"}</p>
                    <p className="truncate text-xs text-slate-500">
                      {s.user.email} · {s.sources.toLowerCase().replace(/,/g, ", ")} · {s.results} jobs · {timeAgo(s.createdAt)}
                    </p>
                    {s.error ? <p className="text-xs text-red-600">{s.error}</p> : null}
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-semibold text-amber-700">Apify {usd(s.apifyCostMicros)}</p>
                    <p className="text-slate-500">
                      charged {usd(s.chargedMicros)} · {s.cachedRuns}/{s.cachedRuns + s.liveRuns} cached
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No searches logged yet.</p>
          )}
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-2 font-semibold text-slate-900">
            <Database className="size-4 text-sky-600" /> Shared search cache
          </p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Cached searches stored" value={String(cache._count._all)} />
            <Row label="Times reused" value={String(cache._sum.hits ?? 0)} />
            <Row label="Apify cost avoided" value={usd(cache._sum.savedMicros ?? 0)} />
            <Row label="Reused for" value={`${CACHE_HOURS} hours`} />
            <Row label="Users pay for cached results" value={`${CACHED_CHARGE_PCT}% of normal price`} />
          </dl>
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
            When two users search the same keyword, location and date window on the same site within {CACHE_HOURS} hours, the second search reuses the first
            one&apos;s results instead of paying Apify again. Change this with <code>SEARCH_CACHE_HOURS</code> and <code>CACHED_SEARCH_CHARGE_PCT</code>.
          </p>
        </Card>
      </div>
    </>
  );
}

const TONES = {
  violet: "bg-brand-50 text-brand-600 ring-brand-100",
  sky: "bg-sky-50 text-sky-600 ring-sky-100",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
  red: "bg-red-50 text-red-600 ring-red-100",
};

function Kpi({ icon: Icon, label, value, hint, tone }: { icon: typeof Users; label: string; value: string; hint: string; tone: keyof typeof TONES }) {
  return (
    <Card className="p-4 sm:p-5">
      <span className={cn("flex size-9 items-center justify-center rounded-xl ring-1", TONES[tone])}>
        <Icon className="size-4" />
      </span>
      <p className="mt-3 text-xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-2xl">{value}</p>
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <p className="text-xs text-slate-400">{hint}</p>
    </Card>
  );
}

function Mini({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="px-4 py-3">
      <p className="text-xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

/** All Apify accounts searches rotate across: totals, then each account's usage with its ID. */
function ApifyAccountsCard({ accounts }: { accounts: ApifyAccount[] }) {
  const t = apifyTotals(accounts);
  const dollars = (n: number) => `$${n.toFixed(2)}`;
  const totalPct = t.limitUsd ? Math.min(100, (t.usedUsd / t.limitUsd) * 100) : 0;
  return (
    <Card className="mb-6 overflow-hidden">
      <CardHeader
        title="Apify accounts"
        description="Searches use the first token that works and move to the next when one runs out (APIFY_TOKENS). Usage is for this billing cycle."
      />
      {accounts.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 p-4 sm:grid-cols-4 sm:p-5">
            <Total
              label="Tokens"
              value={String(t.tokens)}
              hint={t.working === t.tokens ? "all working" : `${t.working} working · ${t.tokens - t.working} failing`}
              bad={t.working < t.tokens}
            />
            <Total label="Total used" value={dollars(t.usedUsd)} hint="across all accounts" />
            <Total
              label="Total limit"
              value={t.limitUsd ? dollars(t.limitUsd) : "–"}
              hint={t.unlimited ? `${t.unlimited} account${t.unlimited > 1 ? "s" : ""} with no limit` : "sum of monthly limits"}
              bad={t.unlimited > 0}
            />
            <Total
              label="Total left"
              value={t.limitUsd ? dollars(t.leftUsd) : "–"}
              hint={t.limitUsd ? `${Math.round(totalPct)}% used` : "set limits in Apify"}
              bad={t.limitUsd > 0 && totalPct > 85}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Account ID</th>
                  <th className="px-4 py-3 font-semibold">Token</th>
                  <th className="px-4 py-3 font-semibold">Plan</th>
                  <th className="px-4 py-3 text-right font-semibold">Used</th>
                  <th className="px-4 py-3 text-right font-semibold">Limit</th>
                  <th className="px-4 py-3 text-right font-semibold">Left</th>
                  <th className="px-4 py-3 font-semibold">Usage</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map(({ position, tokenHint, result }) => {
                  if (!result.ok) {
                    return (
                      <tr key={position}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{position}</td>
                        <td className="px-4 py-3 text-slate-400">–</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{tokenHint}</td>
                        <td colSpan={5} className="px-4 py-3 text-red-600">
                          <span className="flex items-center gap-2">
                            <AlertTriangle className="size-4 shrink-0" /> {result.error}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Status tone="red">Failing</Status>
                        </td>
                      </tr>
                    );
                  }
                  const u = result.usage;
                  const left = u.limitUsd === null ? null : Math.max(0, u.limitUsd - u.usedUsd);
                  const pctUsed = u.limitUsd ? Math.min(100, (u.usedUsd / u.limitUsd) * 100) : 0;
                  return (
                    <tr key={position} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-900">{position}</td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs text-slate-900">{u.accountId || "–"}</p>
                        {u.username ? <p className="text-xs text-slate-500">{u.username}</p> : null}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{tokenHint}</td>
                      <td className="px-4 py-3 text-slate-600">{u.plan || "–"}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-900">{dollars(u.usedUsd)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">{u.limitUsd === null ? "No limit" : dollars(u.limitUsd)}</td>
                      <td
                        className={cn(
                          "px-4 py-3 text-right font-semibold tabular-nums",
                          left === null ? "text-slate-400" : pctUsed > 85 ? "text-red-600" : "text-emerald-600",
                        )}
                      >
                        {left === null ? "–" : dollars(left)}
                      </td>
                      <td className="px-4 py-3">
                        {u.limitUsd !== null ? (
                          <div className="w-28">
                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={cn("h-full rounded-full", pctUsed > 85 ? "bg-red-500" : pctUsed > 60 ? "bg-amber-500" : "bg-brand-500")}
                                style={{ width: `${pctUsed}%` }}
                              />
                            </div>
                            <p className="mt-1 whitespace-nowrap text-xs text-slate-500">
                              {Math.round(pctUsed)}%
                              {u.cycleEnd ? ` · resets ${u.cycleEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">–</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {left === 0 ? (
                          <Status tone="red">Limit reached</Status>
                        ) : pctUsed > 85 ? (
                          <Status tone="amber">Almost out</Status>
                        ) : (
                          <Status tone="emerald">Working</Status>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="flex items-center gap-2 p-5 text-sm text-red-600">
          <AlertTriangle className="size-4" /> No Apify token is set (APIFY_TOKENS).
        </p>
      )}
    </Card>
  );
}

function Total({ label, value, hint, bad = false }: { label: string; value: string; hint: string; bad?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className={cn("text-xs", bad ? "text-red-600" : "text-slate-400")}>{hint}</p>
    </div>
  );
}

const STATUS_TONES = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
};

function Status({ tone, children }: { tone: keyof typeof STATUS_TONES; children: string }) {
  return <span className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1", STATUS_TONES[tone])}>{children}</span>;
}
