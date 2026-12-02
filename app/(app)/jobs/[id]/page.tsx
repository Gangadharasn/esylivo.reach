import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  History,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  ScanText,
  Target,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/badges";
import { CompanyLogo } from "@/components/company-logo";
import { SourceLogo } from "@/components/source-logo";
import { TechChip } from "@/components/tech-chip";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { companyInfo } from "@/lib/company";
import { draftEmail, smtpReady } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { splitList } from "@/lib/profile";
import { matchJob } from "@/lib/skills";
import { sourceLabel } from "@/lib/sources";
import { cn, timeAgo } from "@/lib/utils";

import { ApplyOnSite } from "./apply-on-site";
import { Composer } from "./composer";
import { SaveJob } from "./save-job";

export const metadata: Metadata = { title: "Review job" };

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const post = await prisma.jobPost.findFirst({
    where: { id, userId: user.id },
    include: { applications: { orderBy: { createdAt: "desc" } } },
  });
  if (!post) notFound();

  const { matched, missing } = matchJob(post.content, splitList(user.skills));
  const draft = draftEmail(user, post);
  const emails = post.emails ? post.emails.split(",") : [];
  const phones = post.phones ? post.phones.split(",") : [];
  const site = sourceLabel(post.source);
  const siteUrl = post.applyUrl || post.url;
  const isBoard = post.source !== "LINKEDIN";
  const { company, domain, logo, lookup } = companyInfo({ ...post, emails });
  const companyName = company || post.authorName || "Company";
  const score = post.matchScore;
  const scoreTone = score >= 70 ? "text-emerald-600" : score >= 40 ? "text-amber-600" : "text-slate-500";
  const barTone = score >= 70 ? "bg-emerald-500" : score >= 40 ? "bg-amber-500" : "bg-slate-400";

  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: IndianRupee, label: "Salary", value: post.salary ? post.salary.replace(/^₹\s?/, "₹") : "Not disclosed" },
    { icon: MapPin, label: "Location", value: post.location || "Not listed" },
    { icon: Briefcase, label: "Experience", value: post.experience || "Not listed" },
    { icon: Clock, label: "Posted", value: post.postedAt ? timeAgo(post.postedAt) : "Recently" },
  ];

  return (
    <>
      <Link href="/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Back to jobs
      </Link>

      {/* Hero: who's hiring, the role, the key facts and the main action */}
      <section className="mb-6 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <CompanyLogo name={companyName} src={logo} domain={domain} lookup={lookup} size={48} className="rounded-xl ring-1 ring-slate-200" />
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{companyName}</p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <SourceLogo source={post.source} size={16} /> via {site}
                  {post.postedAt ? <> · {timeAgo(post.postedAt)}</> : null}
                </p>
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-medium leading-tight tracking-tight text-slate-900 sm:text-4xl">{post.jobTitle || "Hiring post"}</h1>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
              {post.experience ? <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700">{post.experience}</span> : null}
              {post.location ? <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700">{post.location}</span> : null}
              {matched.slice(0, 4).map((s) => (
                <TechChip key={s} skill={s} />
              ))}
              {post.status !== "NEW" ? <StatusBadge status={post.status} /> : null}
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 lg:w-72">
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-slate-500">Your match</span>
                <span className={cn("text-2xl font-semibold tabular-nums", scoreTone)}>{score}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className={cn("h-full rounded-full", barTone)} style={{ width: `${score}%` }} />
              </div>
            </div>
            {isBoard && siteUrl ? (
              <ApplyOnSite postId={post.id} url={siteUrl} site={site} applied={post.status === "APPLIED"} />
            ) : emails.length ? (
              <a href="#email" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                <Mail className="size-4" /> Email the recruiter
              </a>
            ) : null}
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <a
                href={`/api/jobs/${post.id}/resume`}
                target="_blank"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
              >
                <FileText className="size-4" /> Tailored resume
              </a>
              <SaveJob postId={post.id} saved={post.saved} />
            </div>
          </div>
        </div>

        {/* Key facts */}
        <dl className="grid grid-cols-2 border-t border-slate-100 sm:grid-cols-4">
          {facts.map(({ icon: Icon, label, value }, i) => (
            <div key={label} className={cn("flex items-start gap-3 px-6 py-4 sm:px-8", i > 0 && "sm:border-l sm:border-slate-100", i % 2 === 1 && "max-sm:border-l max-sm:border-slate-100", i > 1 && "max-sm:border-t max-sm:border-slate-100")}>
              <Icon className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="break-words text-sm font-semibold text-slate-900">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 sm:px-8">
              <h2 className="font-semibold text-slate-900">{isBoard ? "About the job" : "The hiring post"}</h2>
              {post.url ? (
                <a href={post.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                  Open on {site} <ExternalLink className="size-3.5" />
                </a>
              ) : null}
            </div>
            <div className="whitespace-pre-line px-6 py-6 text-[15px] leading-7 text-slate-700 sm:px-8">{post.content}</div>
          </section>

          <section id="email" className="scroll-mt-24 rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
            <div className="border-b border-slate-100 px-6 py-4 sm:px-8">
              <h2 className="font-semibold text-slate-900">Email to the recruiter</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {emails.length || !isBoard
                  ? "Edit anything before sending. Your tailored resume is attached automatically."
                  : `This listing has no recruiter email. Apply on ${site} instead, or add an email if you have one.`}
              </p>
            </div>
            <div className="px-6 py-5 sm:px-8">
              <Composer
                postId={post.id}
                emails={emails}
                subject={draft.subject}
                body={draft.body}
                canSend={smtpReady(user)}
                aiAvailable={aiEnabled()}
                alreadySent={post.status === "SENT"}
              />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <SideCard icon={Target} title="Skills match">
            {matched.length ? (
              <div className="flex flex-wrap gap-1.5">
                {matched.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="size-3" /> {s}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">None of your profile skills appear in this post.</p>
            )}
            {missing.length ? (
              <>
                <p className="mb-1.5 mt-4 text-xs text-slate-500">Asked for, not in your profile</p>
                <div className="flex flex-wrap gap-1.5">
                  {missing.map((s) => (
                    <TechChip key={s} skill={s} className="text-xs text-slate-600" />
                  ))}
                </div>
                <Link href="/profile#skills" className="mt-3 inline-block text-xs font-medium text-brand-700 hover:underline">
                  Have these? Add them to your profile →
                </Link>
              </>
            ) : null}
          </SideCard>

          <SideCard icon={UserRound} title="Contact">
            {emails.length || phones.length ? (
              <div className="space-y-2 text-sm">
                {emails.map((e) => (
                  <a key={e} href={`mailto:${e}`} className="flex min-w-0 items-center gap-2 text-slate-700 hover:text-brand-700">
                    <Mail className="size-4 shrink-0 text-slate-400" /> <span className="truncate">{e}</span>
                  </a>
                ))}
                {phones.map((p) => (
                  <a key={p} href={`tel:${p}`} className="flex items-center gap-2 text-slate-700 hover:text-brand-700">
                    <Phone className="size-4 shrink-0 text-slate-400" /> {p}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                {isBoard ? `No email or phone in the listing. Apply on ${site}.` : "The post has no email or phone. Message them on LinkedIn instead."}
              </p>
            )}
            {post.authorUrl ? (
              <a href={post.authorUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
                View {post.authorName.split(" ")[0] || "their"} profile <ExternalLink className="size-3.5" />
              </a>
            ) : null}
          </SideCard>

          <SideCard icon={FileText} title="Get ready for this job">
            <p className="mb-3 text-sm text-slate-600">Your resume is rebuilt for this job: matching skills first, most relevant experience on top.</p>
            <div className="space-y-1">
              <SideLink href={`/api/jobs/${post.id}/resume`} icon={FileText} external>
                Preview tailored resume
              </SideLink>
              <SideLink href={`/ats?job=${post.id}`} icon={ScanText}>
                Check its ATS score
              </SideLink>
              <SideLink href={`/study?job=${post.id}`} icon={GraduationCap}>
                Prepare for the interview
              </SideLink>
            </div>
          </SideCard>

          {post.applications.length ? (
            <SideCard icon={History} title="History">
              <ul className="space-y-2 text-sm">
                {post.applications.map((a) => (
                  <li key={a.id}>
                    <span className={a.status === "SENT" ? "text-emerald-700" : "text-red-600"}>
                      {a.channel !== "EMAIL" ? `Applied on ${sourceLabel(a.channel)}` : a.status === "SENT" ? `Emailed ${a.toEmail}` : `Failed to email ${a.toEmail}`}
                    </span>{" "}
                    · {timeAgo(a.createdAt)}
                    {a.auto ? " · autopilot" : ""}
                    {a.error ? <p className="text-xs text-red-600">{a.error}</p> : null}
                  </li>
                ))}
              </ul>
            </SideCard>
          ) : null}
        </aside>
      </div>
    </>
  );
}

function SideCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Icon className="size-4 text-brand-600" /> {title}
      </h2>
      {children}
    </section>
  );
}

function SideLink({ href, icon: Icon, external, children }: { href: string; icon: LucideIcon; external?: boolean; children: React.ReactNode }) {
  const cls = "flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900";
  return external ? (
    <a href={href} target="_blank" className={cls}>
      <Icon className="size-4 text-slate-400" /> {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      <Icon className="size-4 text-slate-400" /> {children} <span className="ml-auto text-slate-300">→</span>
    </Link>
  );
}
