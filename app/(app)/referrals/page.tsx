import { CheckCircle2, Clock, Gift, Share2, UserPlus, Wallet } from "lucide-react";
import type { Metadata } from "next";

import { Avatar } from "@/components/badges";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { appUrl } from "@/lib/google";
import { formatCredits, PRO_PRICE_USD } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { ensureReferralCode, REFERRAL_FRIEND_BONUS_USD, REFERRAL_REWARD_USD } from "@/lib/referrals";
import { timeAgo } from "@/lib/utils";

import { CopyLink } from "./copy-link";

export const metadata: Metadata = { title: "Refer & earn" };

export default async function ReferralsPage() {
  const user = await requireUser();
  const code = await ensureReferralCode(user);
  const link = `${appUrl()}/r/${code}`;

  const [friends, rewards] = await Promise.all([
    prisma.user.findMany({
      where: { referredById: user.id },
      select: { id: true, name: true, createdAt: true, referralRewardedAt: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.creditTransaction.aggregate({
      where: { userId: user.id, kind: "REFERRAL", reference: { startsWith: "referral:" } },
      _sum: { amountMicros: true },
    }),
  ]);
  const paid = friends.filter((f) => f.referralRewardedAt).length;
  const earned = rewards._sum.amountMicros ?? 0;

  const message = `I'm using Esylivo JobHunt to find jobs on LinkedIn, Naukri, Indeed & Foundit and apply with a tailored resume. Join with my link: ${link}`;
  const shares = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(message)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Find jobs faster with Esylivo JobHunt")}` },
    { label: "Email", href: `mailto:?subject=${encodeURIComponent("Try Esylivo JobHunt")}&body=${encodeURIComponent(message)}` },
  ];

  const steps = [
    { icon: Share2, title: "Share your link", body: "Send it on WhatsApp, LinkedIn or anywhere. It's remembered for 30 days after your friend clicks it." },
    {
      icon: UserPlus,
      title: "Your friend signs up",
      body:
        REFERRAL_FRIEND_BONUS_USD > 0
          ? `They get $${REFERRAL_FRIEND_BONUS_USD} extra credit on top of the usual free credit.`
          : "They get the usual free credit to try it out.",
    },
    {
      icon: Wallet,
      title: `They upgrade to Pro ($${PRO_PRICE_USD}/month)`,
      body: `As soon as their first payment succeeds, $${REFERRAL_REWARD_USD} of credit is added to your account. Once per friend.`,
    },
  ];

  return (
    <>
      <PageHeader title="Refer & earn" description={`Invite friends. When a friend makes their first payment, you get $${REFERRAL_REWARD_USD} of credit.`} />

      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-fuchsia-700 p-6 text-white shadow-xl shadow-brand-900/20 sm:p-8">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <div className="relative grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-200">
              <Gift className="size-4" /> Your invite link
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Earn ${REFERRAL_REWARD_USD} for every friend who upgrades</h2>
            <div className="mt-5 rounded-2xl bg-white p-3 text-slate-900">
              <CopyLink link={link} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {shares.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium ring-1 ring-white/20 hover:bg-white/20"
                >
                  <Share2 className="size-3.5" /> {s.label}
                </a>
              ))}
            </div>
            <p className="mt-3 text-xs text-brand-200/80">
              Code: <strong className="font-mono text-white">{code}</strong>
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
            {[
              ["Joined", friends.length],
              ["Paid", paid],
              ["Earned", formatCredits(earned)],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl bg-white/10 px-2 py-4 ring-1 ring-white/15 backdrop-blur">
                <p className="text-2xl font-bold tabular-nums">{value}</p>
                <p className="text-[11px] font-medium uppercase tracking-wide text-brand-200">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card>
          <CardHeader title="How it works" />
          <ol className="space-y-4 p-5">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {i + 1}. {title}
                  </p>
                  <p className="text-sm text-slate-500">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title="Your referrals"
            description={friends.length ? `${friends.length} friend${friends.length === 1 ? "" : "s"} joined with your link` : undefined}
          />
          {friends.length ? (
            <ul className="divide-y divide-slate-100">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={f.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{privateName(f.name)}</p>
                    <p className="text-xs text-slate-500">Joined {timeAgo(f.createdAt)}</p>
                  </div>
                  {f.referralRewardedAt ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 className="size-3.5" /> +${REFERRAL_REWARD_USD} earned
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      <Clock className="size-3.5" /> Not upgraded yet
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-fuchsia-50 ring-1 ring-brand-100">
                <Gift className="size-6 text-brand-500" />
              </span>
              <p className="mt-3 max-w-xs text-sm text-slate-500">No referrals yet. Share your link and they&apos;ll show up here.</p>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

/** "Priya S." so a referrer doesn't see friends' full names. */
function privateName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
}
