import { ArrowDownLeft, ArrowUpRight, Briefcase, CalendarDays, CheckCircle2, Coins, FileDown, Gift, Search, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentsBypassed } from "@/lib/dodo";
import { formatCredits, MICROS, RESUME_DOWNLOAD_USD, toMicros, TOPUP_OPTIONS_USD } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { searchCostEstimate } from "@/lib/search";
import { cn, timeAgo } from "@/lib/utils";

import { ManageButton } from "./billing-buttons";
import { AddCreditButton, AddCreditDialog, Donut, QuickRecharge, SpendChart, type QuickOption, type SpendDay } from "./wallet-ui";

export const metadata: Metadata = { title: "Wallet & credits" };

const DAYS = 30;

// How each kind of credit movement shows in the list.
const KINDS: Record<string, { tag: string; icon: typeof Coins }> = {
  TOPUP: { tag: "Top-up", icon: ArrowDownLeft },
  SIGNUP_BONUS: { tag: "Free credit", icon: Gift },
  REFERRAL: { tag: "Referral", icon: Gift },
  SUBSCRIPTION: { tag: "Pro plan", icon: ArrowDownLeft },
  SEARCH: { tag: "Search", icon: ArrowUpRight },
  RESUME: { tag: "Resume download", icon: FileDown },
  ADJUSTMENT: { tag: "Adjustment", icon: Coins },
};

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const dayLabel = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const usd = (micros: number) => micros / MICROS;
const money = (n: number) => `$${n < 10 && n > 0 ? n.toFixed(2) : Math.abs(Math.round(n)).toLocaleString("en-US")}`;

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  const user = await requireUser();
  const { added } = await searchParams;
  const testMode = paymentsBypassed();

  // The last 30 days, today included, in UTC days.
  const today = new Date();
  const from = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (DAYS - 1)));
  const [logs, history, spends, totals] = await Promise.all([
    prisma.searchLog.findMany({ where: { userId: user.id, createdAt: { gte: from } }, select: { createdAt: true, chargedMicros: true, results: true } }),
    prisma.creditTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.creditTransaction.findMany({ where: { userId: user.id, createdAt: { gte: from }, amountMicros: { lt: 0 } }, select: { createdAt: true, amountMicros: true, kind: true } }),
    prisma.creditTransaction.groupBy({ by: ["kind"], where: { userId: user.id }, _sum: { amountMicros: true } }),
  ]);

  // Spending comes from the ledger (searches and resume downloads); search counts from the log.
  const byDay = new Map<string, { spent: number; searches: number }>();
  const bucket = (date: Date) => {
    const k = dayKey(date);
    const d = byDay.get(k) ?? { spent: 0, searches: 0 };
    byDay.set(k, d);
    return d;
  };
  for (const t of spends) bucket(t.createdAt).spent -= t.amountMicros;
  for (const l of logs) bucket(l.createdAt).searches += 1;

  // Spend summary (last 30 days) and usage summary (all credit ever added).
  const spentOn = (kind: string) => usd(-spends.filter((t) => t.kind === kind).reduce((s, t) => s + t.amountMicros, 0));
  const searchSpend = spentOn("SEARCH");
  const resumeSpend = spentOn("RESUME");
  const otherSpend = usd(-spends.reduce((s, t) => s + t.amountMicros, 0)) - searchSpend - resumeSpend;
  const sumOf = (kinds: string[]) => usd(totals.filter((t) => kinds.includes(t.kind)).reduce((s, t) => s + Math.max(0, t._sum.amountMicros ?? 0), 0));
  const addedPaid = sumOf(["TOPUP", "SUBSCRIPTION"]);
  const addedFree = sumOf(["SIGNUP_BONUS", "REFERRAL", "ADJUSTMENT"]);
  const creditAdded = addedPaid + addedFree;
  const left = Math.max(0, usd(user.creditMicros));
  const used = Math.max(0, creditAdded - left);
  const usedPct = creditAdded > 0 ? Math.round((used / creditAdded) * 100) : 0;
  const days: SpendDay[] = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(from.getTime() + i * 86_400_000);
    const v = byDay.get(dayKey(d));
    return { label: dayLabel(d), spentUsd: usd(v?.spent ?? 0), searches: v?.searches ?? 0 };
  });

  const spent = usd(-spends.reduce((s, t) => s + t.amountMicros, 0));
  const jobsFound = logs.reduce((s, l) => s + l.results, 0);
  const dailyAvg = spent / DAYS;
  const perSearch = usd(searchCostEstimate(user));
  const balance = usd(user.creditMicros);

  // How long each amount lasts: at the user's own pace if they've been searching, else in searches.
  const estimate = (amount: number) =>
    dailyAvg > 0
      ? `≈ ${Math.max(1, Math.floor(amount / dailyAvg)).toLocaleString("en-US")} days at your pace`
      : perSearch > 0
        ? `≈ ${Math.max(1, Math.floor(amount / perSearch))} searches`
        : "";
  // Recommended: the smallest amount that covers about a month of the user's own spending.
  const recommended = dailyAvg > 0 ? (TOPUP_OPTIONS_USD.find((a) => a >= dailyAvg * 30) ?? TOPUP_OPTIONS_USD.at(-1)) : TOPUP_OPTIONS_USD[1];
  const options: QuickOption[] = TOPUP_OPTIONS_USD.map((a) => ({ usd: a, estimate: estimate(a), recommended: a === recommended }));
  const daysLeft = dailyAvg > 0 ? Math.floor(Math.max(0, balance) / dailyAvg) : null;

  // People who bought the old monthly Pro plan can still manage or cancel it.
  const legacyPro = user.plan === "PRO" && Boolean(user.subscriptionId);

  const stats = [
    { icon: Coins, label: "Spent", value: money(spent), hint: `last ${DAYS} days` },
    { icon: CalendarDays, label: "Daily average", value: money(dailyAvg), hint: "your burn rate" },
    { icon: Search, label: "Searches", value: logs.length.toLocaleString("en-US"), hint: `last ${DAYS} days` },
    { icon: Briefcase, label: "Jobs found", value: jobsFound.toLocaleString("en-US"), hint: `last ${DAYS} days` },
  ];

  return (
    <>
      <PageHeader title="Wallet" description="Prepaid credit for job searches. Add it once; it never expires." />

      {added ? (
        <p className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0" />
          {testMode
            ? `$${added} has been added to your wallet.`
            : `Thanks! $${added} is added to your wallet as soon as the payment is confirmed, usually within a minute.`}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Balance + quick recharge */}
        <section className="grid overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-6 border-slate-100 p-6 max-md:border-b md:border-r">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Wallet className="size-4" /> Wallet balance
              </p>
              <p className={cn("mt-4 text-5xl font-bold tabular-nums tracking-tight", balance < 0 ? "text-slate-500" : "text-slate-900")}>{formatCredits(user.creditMicros)}</p>
              <p className="mt-2 text-sm text-slate-500">
                {balance <= 0
                  ? "Add credit to keep searching for jobs."
                  : daysLeft !== null
                  ? `Lasts about ${daysLeft} day${daysLeft === 1 ? "" : "s"} at your pace.`
                  : perSearch > 0
                    ? `A search with your settings uses up to ${money(perSearch)}.`
                    : "Searches use credit only for the results they find."}
              </p>
            </div>
            <div className="space-y-3">
              <AddCreditButton className="w-full sm:w-auto" />
              <p className="text-xs text-slate-400">Pay once · never expires · no subscription</p>
            </div>
          </div>
          <div className="p-6">
            <h2 className="font-semibold text-slate-900">Quick recharge</h2>
            <p className="mb-4 mt-0.5 text-sm text-slate-500">Pick an amount and see how long it lasts.</p>
            <QuickRecharge options={options} />
          </div>
        </section>

        {/* Usage summary */}
        <section className="grid grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
          {stats.map(({ icon: Icon, label, value, hint }, i) => (
            <div key={label} className={cn("p-5 sm:p-6", i % 2 === 1 && "border-l border-slate-100", i > 1 && "border-t border-slate-100")}>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Icon className="size-3.5" /> {label}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
              <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
            </div>
          ))}
        </section>
      </div>

      {/* Spend and usage summaries */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200">
          <h2 className="font-semibold text-slate-900">Spend summary</h2>
          <p className="mb-5 mt-0.5 text-sm text-slate-500">Where your credit went in the last {DAYS} days.</p>
          <Donut
            center={money(spent)}
            centerHint={`spent in ${DAYS} days`}
            slices={[
              { label: "Job searches", value: searchSpend, display: money(searchSpend), color: "#fc7819", hint: `${logs.length} search${logs.length === 1 ? "" : "es"} · ${jobsFound} jobs found` },
              { label: "Resume downloads", value: resumeSpend, display: money(resumeSpend), color: "#171717", hint: `${formatCredits(toMicros(RESUME_DOWNLOAD_USD))} per new version` },
              ...(otherSpend > 0.004 ? [{ label: "Other", value: otherSpend, display: money(otherSpend), color: "#94a3b8" }] : []),
            ]}
          />
        </section>
        <section className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200">
          <h2 className="font-semibold text-slate-900">Usage summary</h2>
          <p className="mb-5 mt-0.5 text-sm text-slate-500">All the credit you&apos;ve added, and how much is left.</p>
          <Donut
            center={`${usedPct}%`}
            centerHint="of your credit used"
            slices={[
              { label: "Used", value: used, display: money(used), color: "#fc7819", hint: "Searches and downloads so far" },
              { label: "Left in wallet", value: left, display: money(left), color: "#171717", hint: left <= 0 ? "Add credit to keep searching" : daysLeft !== null ? `About ${daysLeft} day${daysLeft === 1 ? "" : "s"} at your pace` : "Never expires" },
            ]}
          />
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {money(creditAdded)} added in total: {money(addedPaid)} paid{addedFree > 0 ? ` + ${money(addedFree)} free (sign-up and referrals)` : ""}.
          </p>
        </section>
      </div>

      {/* Daily spending */}
      <section className="mt-6 rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Daily spending</h2>
            <p className="text-sm text-slate-500">Credit used each day by searches and resume downloads. Hover a bar for details.</p>
          </div>
          <p className="text-xs text-slate-400">
            {days[0].label} – {days.at(-1)?.label}
          </p>
        </div>
        <div className="px-4 py-5 sm:px-6">
          {spent > 0 ? (
            <SpendChart days={days} />
          ) : (
            <p className="py-14 text-center text-sm text-slate-500">No searches in the last {DAYS} days yet.</p>
          )}
        </div>
      </section>

      {legacyPro ? (
        <Card className="mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-600">
            <p className="font-semibold text-slate-900">You&apos;re on the old monthly Pro plan</p>
            <p>
              {user.planStatus === "cancelled"
                ? `Cancelled: it won't renew after ${user.planRenewsAt?.toLocaleDateString("en-IN") ?? "this period"}.`
                : user.planStatus === "past_due"
                  ? "The last payment failed. Update your card or cancel it."
                  : `It renews${user.planRenewsAt ? ` on ${user.planRenewsAt.toLocaleDateString("en-IN")}` : " monthly"}. You can cancel it and add credit as you need instead.`}
            </p>
          </div>
          <ManageButton />
        </Card>
      ) : null}

      {/* Recent transactions */}
      <section className="mt-6 rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">Recent transactions</h2>
          <Link href="/jobs" className="text-sm font-medium text-brand-700 hover:underline">
            Find jobs
          </Link>
        </div>
        {history.length ? (
          <ul className="divide-y divide-slate-100">
            {history.map((t) => {
              const k = KINDS[t.kind] ?? KINDS.ADJUSTMENT;
              const credit = t.amountMicros >= 0;
              return (
                <li key={t.id} className="flex items-center gap-3 px-6 py-3.5">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", credit ? "bg-emerald-50 text-emerald-600" : "bg-brand-50 text-brand-600")}>
                    <k.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{t.description}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      {timeAgo(t.createdAt)}
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">{k.tag}</span>
                    </p>
                  </div>
                  <span className={cn("shrink-0 text-sm font-semibold tabular-nums", credit ? "text-emerald-600" : "text-slate-900")}>
                    {credit ? "+" : ""}
                    {formatCredits(t.amountMicros)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-6 py-10 text-center text-sm text-slate-500">No credit activity yet.</p>
        )}
      </section>

      <AddCreditDialog testMode={testMode} />
    </>
  );
}
