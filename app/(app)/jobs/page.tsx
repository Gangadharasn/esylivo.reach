import { Lightbulb, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SearchStatus } from "@/components/search-status";
import { Input, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { careerStage, jobWhereForStage } from "@/lib/career";
import { profileCourse, usingProfileKeywords } from "@/lib/queries";
import { companyInfo } from "@/lib/company";
import { smtpReady } from "@/lib/outreach";
import { prisma } from "@/lib/prisma";
import { formatCredits } from "@/lib/pricing";
import { searchCostEstimate, searchKeywords, searchStatusProps } from "@/lib/search";
import { parseSources, SOURCE_KEYS, SOURCES } from "@/lib/sources";
import { cn, timeAgo } from "@/lib/utils";

import { FilterSelect } from "./filter-select";
import { JobsTable } from "./jobs-table";
import { OpenSearchSettingsButton, SearchDrawer } from "./search-drawer";

export const metadata: Metadata = { title: "Jobs" };

// Jobs you've applied to live on the Applications page, so the list only sorts what's left.
const STATUS_TABS = [
  { key: "new", label: "To apply" },
  { key: "saved", label: "Saved" },
  { key: "skipped", label: "Skipped" },
];

const CONTACT_FILTERS = [
  { key: "any", label: "Any contact" },
  { key: "email", label: "Has email" },
  { key: "phone", label: "Has mobile no." },
  { key: "both", label: "Email + mobile" },
  { key: "none", label: "No contact" },
];

const FILTER_SELECT = "rounded-lg border border-slate-200 bg-white py-2 pl-2.5 pr-7 text-sm text-slate-700 hover:border-slate-300";

type Params = { status?: string; contact?: string; source?: string; q?: string; min?: string; show?: string };

// Jobs rendered at first; "Show more" adds this many again (each card is ~8 KB of page).
const PAGE_SIZE = 60;
const MAX_SHOWN = 300;

export default async function JobsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireUser();
  const params = await searchParams;
  const status = STATUS_TABS.some((t) => t.key === params.status) ? params.status! : "new";
  const contact = CONTACT_FILTERS.some((c) => c.key === params.contact) ? params.contact! : "any";
  const source = (SOURCE_KEYS as readonly string[]).includes(params.source ?? "") ? params.source! : "any";
  const minScore = Math.max(0, Math.min(100, Number(params.min) || 0));
  const query = (params.q ?? "").trim();
  const shown = Math.min(MAX_SHOWN, Math.max(PAGE_SIZE, Math.round((Number(params.show) || PAGE_SIZE) / PAGE_SIZE) * PAGE_SIZE));

  // Jobs already applied to (emailed or applied on the site) never show here; they're on Applications.
  const savedWhere = { saved: true, status: { notIn: ["SENT", "APPLIED"] } };
  const statusWhere = status === "skipped" ? { status: "SKIPPED" } : status === "saved" ? savedWhere : { status: { in: ["NEW", "FAILED"] } };
  // Students and freshers don't see jobs asking for too much experience; experienced users don't see internships.
  const stageWhere = jobWhereForStage(user.careerStage);
  const hasEmail = { emails: { not: "" } };
  const hasPhone = { phones: { not: "" } };
  const contactWhere =
    contact === "email"
      ? hasEmail
      : contact === "phone"
        ? hasPhone
        : contact === "both"
          ? { AND: [hasEmail, hasPhone] }
          : contact === "none"
            ? { emails: "", phones: "" }
            : {};

  const [found, toApply, savedCount, skippedCount] = await Promise.all([
    prisma.jobPost.findMany({
    where: {
      userId: user.id,
      AND: [stageWhere],
      ...statusWhere,
      ...contactWhere,
      ...(source !== "any" ? { source } : {}),
      matchScore: { gte: minScore },
      ...(query ? { OR: (["content", "authorName", "jobTitle", "company"] as const).map((f) => ({ [f]: { contains: query, mode: "insensitive" as const } })) } : {}),
    },
    orderBy: [{ matchScore: "desc" }, { postedAt: "desc" }],
    // One extra row tells us whether there are more to show.
    take: shown + 1,
    // Only what the cards show: no recruiter-facing fields, and the description is cut below.
    select: {
      id: true, source: true, url: true, applyUrl: true, company: true, location: true, experience: true, salary: true,
      content: true, authorName: true, authorHeadline: true, authorUrl: true, authorAvatar: true, postedAt: true,
      jobTitle: true, emails: true, phones: true, matchedSkills: true, matchScore: true, status: true, saved: true,
    },
    }),
    prisma.jobPost.count({ where: { userId: user.id, AND: [stageWhere], status: { in: ["NEW", "FAILED"] } } }),
    prisma.jobPost.count({ where: { userId: user.id, AND: [stageWhere], ...savedWhere } }),
    prisma.jobPost.count({ where: { userId: user.id, AND: [stageWhere], status: "SKIPPED" } }),
  ]);
  const hasMore = found.length > shown;
  const posts = found.slice(0, shown);
  const counts: Record<string, number> = { new: toApply, saved: savedCount, skipped: skippedCount };

  const link = (patch: Partial<Params>) => ({
    pathname: "/jobs",
    query: Object.fromEntries(
      Object.entries({ status, contact, source, q: query, min: minScore ? String(minScore) : "", show: "", ...patch }).filter(([, v]) => v && v !== "any"),
    ),
  });

  const searchStatus = searchStatusProps(user);
  const stage = careerStage(user.careerStage);
  // What we search for when the user has no keywords of their own.
  const profileQueries = usingProfileKeywords(user) ? searchKeywords(user) : [];

  return (
    <>
      <PageHeader
        title="Jobs"
        description={
          <span className="block max-w-md">
            Best matches first, from LinkedIn, Naukri, Indeed and Foundit. Jobs you&apos;ve applied to move to{" "}
            <Link href="/applications" className="font-medium text-slate-900 underline underline-offset-2">
              Applications
            </Link>
            .
          </span>
        }
        action={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200 max-sm:min-w-0 max-sm:flex-1">
              {STATUS_TABS.map((t) => (
                <Link
                  key={t.key}
                  href={link({ status: t.key })}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-sm font-medium transition-colors max-sm:flex-1 sm:px-3",
                    status === t.key ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  {t.label}
                  <span className={cn("rounded-md px-1.5 text-xs tabular-nums", status === t.key ? "bg-white/15" : "bg-slate-100 text-slate-500")}>{counts[t.key]}</span>
                </Link>
              ))}
            </div>
            <SearchDrawer
              iconOnly
              // Only when there is nothing to search with yet; never on top of a first search that is running.
              openByDefault={!user.lastSearchAt && searchStatus.status !== "running" && !searchKeywords(user).length}
              firstTime={!user.lastSearchAt}
              p={{
                jobKeywords: user.jobKeywords,
                suggested: searchKeywords({ ...user, jobKeywords: "" }).join("\n") || "react developer\nnode.js developer",
                jobLocation: user.jobLocation,
                postedLimit: user.postedLimit,
                postsPerQuery: user.postsPerQuery,
                jobsOnly: user.jobsOnly,
                autoSearch: user.autoSearch,
                careerStage: user.careerStage,
                availableFrom: user.availableFrom,
                course: profileCourse(user),
                jobSources: parseSources(user.jobSources),
                costEstimate: formatCredits(searchCostEstimate(user)),
                credits: formatCredits(user.creditMicros),
              }}
            />
          </div>
        }
      />

      {/* Only while a search is running (it refreshes the list); credit and setup live elsewhere. */}
      {searchStatus.status === "running" ? (
        <div className="mb-6">
          <SearchStatus {...searchStatus} />
        </div>
      ) : null}

      {/* No keywords typed: say what we search for instead (from the course or profile), and offer to add some. */}
      {usingProfileKeywords(user) ? (
        <div className="mb-4 flex flex-col gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-600" />
            {profileQueries.length ? (
              <span>
                <strong>You haven&apos;t added job keywords</strong>, so we search using your{" "}
                {stage === "EXPERIENCED" ? "job title and skills" : "course and skills"}: <strong>{profileQueries.join(" · ")}</strong>. Add your own keywords
                for better matches.
              </span>
            ) : (
              <span>
                <strong>Add job keywords to start searching.</strong>{" "}
                {stage === "EXPERIENCED"
                  ? "Or add your job title and skills to your profile, and we'll search with those."
                  : "Or add your course to your profile, and we'll search with that."}
              </span>
            )}
          </p>
          <OpenSearchSettingsButton className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-600">
            <Plus className="size-4" /> Add keywords
          </OpenSearchSettingsButton>
        </div>
      ) : null}

      {/* Search and filters: the dropdowns apply as soon as you pick an option. */}
      <form className="mb-4 flex flex-wrap items-center gap-2">
        <input type="hidden" name="status" value={status} />
        <div className="relative min-w-48 flex-[1_1_14rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input name="q" defaultValue={query} placeholder="Search jobs" className="bg-white py-2 pl-9" />
        </div>
        <div className="flex gap-2 max-sm:w-full max-sm:[&>*]:min-w-0 max-sm:[&>*]:flex-1">
        <FilterSelect name="contact" defaultValue={contact} className={FILTER_SELECT} aria-label="Contact details">
          {CONTACT_FILTERS.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="source" defaultValue={source} className={FILTER_SELECT} aria-label="Job site">
          <option value="any">All sites</option>
          {SOURCE_KEYS.map((k) => (
            <option key={k} value={k}>
              {SOURCES[k].label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="min" defaultValue={String(minScore)} className={FILTER_SELECT} aria-label="Minimum match">
          {[0, 30, 50, 70].map((m) => (
            <option key={m} value={m}>
              {m ? `${m}%+ match` : "Any match"}
            </option>
          ))}
        </FilterSelect>
        </div>
        {/* Enter in the search box submits; the dropdowns apply on their own. */}
        <button type="submit" className="sr-only">
          Search
        </button>
      </form>

      <JobsTable
          canSend={smtpReady(user)}
          rows={posts.map((p) => {
            const emails = p.emails ? p.emails.split(",") : [];
            const { company, domain, logo, lookup } = companyInfo({ ...p, emails });
            return {
            id: p.id,
            source: p.source,
            url: p.url,
            applyUrl: p.applyUrl,
            company,
            companyDomain: domain,
            companyLookup: lookup,
            logo,
            location: p.location,
            experience: p.experience,
            salary: p.salary,
            // Cards show three lines; sending whole descriptions made this page over a megabyte.
            content: p.content.slice(0, 700),
            authorName: p.authorName,
            authorHeadline: p.authorHeadline,
            authorUrl: p.authorUrl,
            postedAgo: p.postedAt ? timeAgo(p.postedAt) : "",
            postedDate: p.postedAt ? p.postedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "",
            jobTitle: p.jobTitle,
            emails,
            phones: p.phones ? p.phones.split(",") : [],
            matchedSkills: p.matchedSkills ? p.matchedSkills.split(",") : [],
            matchScore: p.matchScore,
            status: p.status,
            saved: p.saved,
            };
          })}
        />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className="text-xs text-slate-400">
          {posts.length} job{posts.length === 1 ? "" : "s"} shown{hasMore && shown >= MAX_SHOWN ? ` (best ${MAX_SHOWN} matches)` : ""}.
        </p>
        {hasMore && shown < MAX_SHOWN ? (
          <Link
            href={link({ show: String(shown + PAGE_SIZE) })}
            scroll={false}
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Show more jobs
          </Link>
        ) : null}
      </div>
    </>
  );
}
