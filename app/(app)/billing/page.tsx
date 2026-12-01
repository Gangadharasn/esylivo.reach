import { Check, Coins, Gift, Search, Sparkles, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";

import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentsBypassed } from "@/lib/dodo";
import { formatCredits, FREE_CREDIT_USD, PRO_CREDIT_USD, PRO_PRICE_USD } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { searchCostEstimate } from "@/lib/search";
import { cn, timeAgo } from "@/lib/utils";

import { ManageButton, UpgradeButton } from "./billing-buttons";

export const metadata: Metadata = { title: "Billing & credits" };

const KIND_ICON = { SIGNUP_BONUS: Gift, SUBSCRIPTION: Sparkles, SEARCH: Search, REFERRAL: Gift, ADJUSTMENT: Coins } as const;

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ upgraded?: string }> }) {
  const user = await requireUser();
  const { upgraded } = await searchParams;
  const history = await prisma.creditTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const perSearch = searchCostEstimate(user);
  const searchesLeft = perSearch ? Math.floor(Math.max(0, user.creditMicros) / perSearch) : 0;
  const isPro = user.plan === "PRO";
  const low = user.creditMicros < perSearch;

  return (
    <>
      <PageHeader title="Billing & credits" description="Searching job sites uses credits. Every account starts with free credit; Pro adds more every month." />

      {upgraded ? (
        <p className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Thanks for upgrading! Your credit is added as soon as the payment is confirmed (usually within a minute).
        </p>
      ) : null}

      {/* Credit balance */}
      <Card className="mb-8 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
            <Coins className="size-6" />
          </span>
          <div>
            <p className="text-sm text-slate-500">Credit balance</p>
            <p className="text-3xl font-semibold tabular-nums text-slate-900">{formatCredits(user.creditMicros)}</p>
          </div>
        </div>
        <div className="max-w-md text-sm text-slate-600 sm:text-right">
          <p>
            A search with your settings uses up to <strong>{formatCredits(perSearch)}</strong>
            {perSearch ? (
              <>
                {" "}
                · about <strong>{searchesLeft}</strong> search{searchesLeft === 1 ? "" : "es"} left
              </>
            ) : null}
            .
          </p>
          {low ? <p className="mt-1 font-medium text-amber-700">Not quite enough for a full search with these settings.</p> : null}
          <p className="mt-1 text-xs text-slate-500">You&apos;re charged for results actually found, so most searches cost less.</p>
        </div>
      </Card>

      {/* Plans */}
      <div className="mb-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Simple, transparent pricing</h2>
        <p className="mt-1 text-sm text-slate-500">No hidden fees. Choose the plan that works for you.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <PlanCard
          tone="dark"
          icon={Gift}
          name="Free"
          blurb="Everything you need to start your search."
          price="$0"
          priceNote="free forever"
          action={
            <p className="w-full rounded-xl bg-white/10 py-2.5 text-center text-sm font-semibold text-white ring-1 ring-white/15">
              {isPro ? "Included in Pro" : "Your current plan"}
            </p>
          }
          features={[`$${FREE_CREDIT_USD} welcome credit`, "All four job sites", "Tailored resumes and email apply", "ATS check and interview prep"]}
          footer="Need more searches? Upgrade to Pro any time."
        />
        <PlanCard
          tone="orange"
          icon={Sparkles}
          name="Pro"
          badge={`$${PRO_CREDIT_USD} credit every month`}
          blurb="Keep the searches running on autopilot."
          price={`$${PRO_PRICE_USD}`}
          priceNote="per month"
          action={
            <div className="w-full space-y-3">
              {isPro ? (
                <>
                  <p className="text-sm text-white/90">
                    {user.planStatus === "cancelled"
                      ? `Cancelled. Pro until ${user.planRenewsAt?.toLocaleDateString("en-IN") ?? "the end of the period"}.`
                      : user.planStatus === "past_due"
                        ? "Payment failed. Please update your card."
                        : `Active${user.planRenewsAt ? `, renews ${user.planRenewsAt.toLocaleDateString("en-IN")}` : ""}.`}
                  </p>
                  {user.lsSubscriptionId ? <ManageButton /> : null}
                  <UpgradeButton label="Buy another month of credit" className={WHITE_BUTTON} />
                </>
              ) : (
                <UpgradeButton label={`Upgrade for $${PRO_PRICE_USD}/month`} className={WHITE_BUTTON} />
              )}
              {paymentsBypassed() ? <p className="text-xs text-white/80">Test mode: no payment is taken.</p> : null}
            </div>
          }
          features={[`$${PRO_CREDIT_USD} credit added every month`, "Unused credit carries over", "Automatic search every few hours", "Auto-apply to new matches", "Everything in Free"]}
          footer="Cancel anytime. Your saved jobs and applications stay."
        />
      </div>

      <Card className="mt-8">
        <CardHeader title="Credit history" />
        {history.length ? (
          <ul className="divide-y divide-slate-100">
            {history.map((t) => {
              const Icon = KIND_ICON[t.kind as keyof typeof KIND_ICON] ?? Coins;
              return (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                  <Icon className="size-4 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-800">{t.description}</p>
                    <p className="text-xs text-slate-500">{timeAgo(t.createdAt)}</p>
                  </div>
                  <span className={cn("text-sm font-semibold tabular-nums", t.amountMicros >= 0 ? "text-emerald-600" : "text-slate-700")}>
                    {t.amountMicros >= 0 ? "+" : ""}
                    {formatCredits(t.amountMicros)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-slate-500">No credit activity yet.</p>
        )}
      </Card>
    </>
  );
}

const WHITE_BUTTON = "bg-white text-ink shadow-none hover:bg-white/90 hover:shadow-none";

const TONES = {
  dark: "bg-gradient-to-br from-neutral-700 via-neutral-900 to-black",
  orange: "bg-gradient-to-br from-brand-500 via-brand-600 to-brand-900",
};

/** Pricing card: a coloured panel with name, price and button, then the feature list and a footnote. */
function PlanCard({
  tone,
  icon: Icon,
  name,
  badge,
  blurb,
  price,
  priceNote,
  action,
  features,
  footer,
}: {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  name: string;
  badge?: string;
  blurb: string;
  price: string;
  priceNote: string;
  action: React.ReactNode;
  features: string[];
  footer: string;
}) {
  return (
    <div className="flex flex-col rounded-3xl bg-white p-2 shadow-card ring-1 ring-slate-200">
      <div className={cn("relative overflow-hidden rounded-2xl p-6 text-white", TONES[tone])}>
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Icon className="size-5" />
            </span>
            {badge ? <span className="rounded-full bg-black/20 px-2.5 py-1 text-xs font-medium ring-1 ring-white/15">{badge}</span> : null}
          </div>
          <p className="mt-5 text-xl font-bold tracking-tight">{name}</p>
          <p className="mt-1 text-sm text-white/75">{blurb}</p>
          <p className="mt-5 flex items-baseline gap-2">
            <span className="text-4xl font-bold tabular-nums tracking-tight">{price}</span>
            <span className="text-sm text-white/70">{priceNote}</span>
          </p>
          <div className="mt-5">{action}</div>
        </div>
      </div>
      <ul className="flex-1 space-y-3 px-4 py-5 text-sm text-slate-700">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-brand-600" />
            {f}
          </li>
        ))}
      </ul>
      <p className="border-t border-slate-100 px-4 py-4 text-xs text-slate-500">{footer}</p>
    </div>
  );
}
