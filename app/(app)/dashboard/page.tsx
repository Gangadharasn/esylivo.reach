import { ArrowRight, Briefcase, CheckCircle2, Circle, Send, SlidersHorizontal, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { GrainPanel } from "@/components/auth/grain-panel";
import { CompanyLogo } from "@/components/company-logo";
import { SearchStatus } from "@/components/search-status";
import { ButtonLink } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { jobWhereForStage } from "@/lib/career";
import { companyInfo } from "@/lib/company";
import { sentToday, smtpReady } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { profileGaps, toProfile } from "@/lib/profile";
import { searchKeywords, searchStatusProps } from "@/lib/search";
import { sourceLabel } from "@/lib/sources";
import { cn, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  // Only jobs that suit the user's stage (see lib/career.ts).
  const fits = jobWhereForStage(user.careerStage);
  const [total, withEmail, strong, sentWeek, todayCount, topNew, recent] = await Promise.all([
    prisma.jobPost.count({ where: { userId: user.id, AND: [fits] } }),
    prisma.jobPost.count({ where: { userId: user.id, AND: [fits], emails: { not: "" } } }),
    prisma.jobPost.count({ where: { userId: user.id, AND: [fits], status: "NEW", matchScore: { gte: 70 } } }),
    prisma.application.count({ where: { userId: user.id, status: "SENT", createdAt: { gte: weekAgo } } }),
    sentToday(user.id),
    prisma.jobPost.findMany({
      where: { userId: user.id, AND: [fits], status: "NEW" },
      orderBy: [{ matchScore: "desc" }, { postedAt: "desc" }],
      take: 6,
    }),
    prisma.application.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5, include: { post: { select: { jobTitle: true } } } }),
  ]);

  const gaps = profileGaps(toProfile(user));
  const setup = [
    { done: gaps.length === 0, label: "Complete your profile", hint: "Better resumes and match scores", href: "/profile" },
    { done: searchKeywords(user).length > 0, label: "Choose job keywords", hint: "Tell us what to search for", href: "/settings#search" },
    { done: smtpReady(user), label: "Connect Gmail", hint: "Email recruiters in one click", href: "/settings" },
    { done: user.autoSend, label: "Turn on auto-apply", hint: "New matches get your resume", href: "/settings#autopilot" },
  ];
  const doneCount = setup.filter((s) => s.done).length;
  const setupDone = doneCount === setup.length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // The only place these numbers appear (credit lives in the top bar).
  const stats = [
    { label: "Jobs found", value: total, hint: "across all job sites" },
    { label: "Strong matches", value: strong, hint: "70%+ and not applied" },
    { label: "Recruiter emails", value: withEmail, hint: total ? `${Math.round((withEmail / total) * 100)}% of jobs` : "in listings" },
    { label: "Sent this week", value: sentWeek, hint: `${todayCount}/${user.dailyLimit} today` },
  ];

  return (
    <>
      {/* Hero with the key numbers */}
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-black text-white shadow-xl shadow-black/20">
        <GrainPanel />
        {/* Keeps the text readable where the grain turns bright orange. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/20" />
        <div className="relative p-6 sm:p-8">
          <p className="text-sm font-medium text-brand-300">
            {greeting}, {user.name.split(" ")[0]}
          </p>
          <h1 className="mt-1.5 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">
            {strong ? `${strong} strong match${strong === 1 ? "" : "es"} waiting for you` : "Let's find your next role"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/70">
            {strong
              ? "These jobs match 70% or more of your skills. Review them and apply with a tailored resume in one click."
              : "We search LinkedIn, Naukri, Indeed and Foundit for you, then tailor your resume to every job we find."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/jobs" className="bg-white text-ink shadow-none hover:bg-white/90">
              <Briefcase className="size-4" /> Review jobs
            </ButtonLink>
            <ButtonLink href="/settings#search" variant="secondary" className="border-white/25 bg-white/10 text-white shadow-none hover:border-white/40 hover:bg-white/20">
              <SlidersHorizontal className="size-4" /> Job keywords
            </ButtonLink>
          </div>
        </div>
        <dl className="relative grid grid-cols-2 border-t border-white/10 bg-black/30 backdrop-blur-sm lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={cn("px-6 py-4 sm:px-8", i % 2 === 1 && "border-l border-white/10", i > 1 && "max-lg:border-t max-lg:border-white/10", i === 2 && "lg:border-l lg:border-white/10")}>
              <dt className="text-xs text-white/60">{s.label}</dt>
              <dd className="mt-0.5">
                <span className="block text-2xl font-bold tabular-nums">{s.value}</span>
                <span className="block text-xs text-white/45">{s.hint}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mb-6">
        <SearchStatus {...searchStatusProps(user)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Best new matches */}
        <section className="min-w-0 rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Best new matches</h2>
              <p className="text-sm text-slate-500">Jobs you haven&apos;t applied to yet</p>
            </div>
            <Link href="/jobs" className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              All jobs <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {topNew.length ? (
            <ul className="divide-y divide-slate-100">
              {topNew.map((p) => {
                const { company, domain, logo, lookup } = companyInfo({ ...p, emails: p.emails ? p.emails.split(",") : [] });
                const name = company || p.authorName || "Company";
                const tone = p.matchScore >= 70 ? "bg-emerald-50 text-emerald-700" : p.matchScore >= 40 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500";
                return (
                  <li key={p.id}>
                    <Link href={`/jobs/${p.id}`} className="group flex items-center gap-4 px-6 py-4 transition-colors hover:bg-slate-50">
                      <CompanyLogo name={name} src={logo} domain={domain} lookup={lookup} size={40} className="rounded-xl ring-1 ring-slate-200" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900 group-hover:text-brand-700">{p.jobTitle || p.content.slice(0, 60)}</p>
                        <p className="truncate text-sm text-slate-500">
                          {name}
                          {p.location ? ` · ${p.location}` : ""} · {sourceLabel(p.source)}
                        </p>
                      </div>
                      <span className={cn("shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums", tone)}>{p.matchScore}%</span>
                      <ArrowRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-600 max-sm:hidden" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={Target} text="Matching jobs appear here after your first search." />
          )}
        </section>

        <aside className="space-y-6">
          {/* Setup checklist, until everything is done */}
          {!setupDone ? (
            <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold text-slate-900">Finish setting up</h2>
                <span className="text-sm font-semibold text-brand-700">
                  {doneCount}/{setup.length}
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${(doneCount / setup.length) * 100}%` }} />
              </div>
              <ul className="mt-4 space-y-1">
                {setup.map((s) => (
                  <li key={s.label}>
                    <Link
                      href={s.href}
                      className={cn("group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors", s.done ? "pointer-events-none" : "hover:bg-slate-50")}
                      aria-disabled={s.done || undefined}
                      tabIndex={s.done ? -1 : undefined}
                    >
                      {s.done ? <CheckCircle2 className="size-5 shrink-0 text-emerald-500" /> : <Circle className="size-5 shrink-0 text-slate-300" />}
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm", s.done ? "text-slate-400 line-through" : "font-medium text-slate-900")}>{s.label}</span>
                        {!s.done ? <span className="block text-xs text-slate-500">{s.hint}</span> : null}
                      </span>
                      {!s.done ? <ArrowRight className="size-4 shrink-0 text-slate-300 group-hover:text-slate-600" /> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Recent applications */}
          <section className="rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Recent applications</h2>
              <Link href="/applications" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                All
              </Link>
            </div>
            {recent.length ? (
              <ul className="divide-y divide-slate-100">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    {a.status === "SENT" ? <CheckCircle2 className="size-5 shrink-0 text-emerald-500" /> : <Circle className="size-5 shrink-0 text-red-400" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{a.post.jobTitle || a.subject}</p>
                      <p className="truncate text-xs text-slate-500">
                        {a.channel === "EMAIL" ? a.toEmail : `Applied on ${sourceLabel(a.channel)}`} · {timeAgo(a.createdAt)}
                        {a.auto ? " · autopilot" : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Send} text="Applications you send will show up here." />
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

function Empty({ icon: Icon, text }: { icon: typeof Send; text: string }) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 ring-1 ring-brand-100">
        <Icon className="size-5 text-brand-500" />
      </span>
      <p className="mt-3 max-w-xs text-sm text-slate-500">{text}</p>
    </div>
  );
}
