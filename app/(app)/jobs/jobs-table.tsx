"use client";

import { Bookmark, Briefcase, Check, Clock, ExternalLink, IndianRupee, Loader2, Mail, MapPin, Phone, Send, SkipForward, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";

import { StatusBadge } from "@/components/badges";
import { CompanyLogo } from "@/components/company-logo";
import { SourceLogo } from "@/components/source-logo";
import { Button } from "@/components/ui";
import { sourceLabel } from "@/lib/sources";
import { cn } from "@/lib/utils";

import { bulkSendAction, deletePostsAction, markAppliedOnSiteAction, sendAction, setSavedAction, setStatusAction } from "./actions";

export type JobRow = {
  id: string;
  source: string;
  url: string;
  applyUrl: string;
  /** Hiring company (from the listing, the poster's headline or their work email). */
  company: string;
  /** Company website domain for the logo, when known. */
  companyDomain: string;
  logo: string;
  location: string;
  experience: string;
  salary: string;
  content: string;
  authorName: string;
  authorHeadline: string;
  authorUrl: string;
  postedAgo: string;
  postedDate: string;
  jobTitle: string;
  emails: string[];
  phones: string[];
  matchedSkills: string[];
  matchScore: number;
  status: string;
  saved: boolean;
};

export function JobsTable({ rows, canSend }: { rows: JobRow[]; canSend: boolean }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const sendable = rows.filter((r) => r.emails.length && r.status !== "SENT" && r.status !== "APPLIED");
  const allSelected = sendable.length > 0 && sendable.every((r) => selected.has(r.id));
  const ids = [...selected];
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(sendable.map((r) => r.id)));
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  function sendOne(row: JobRow) {
    setBusyId(row.id);
    setNotice(null);
    start(async () => {
      const result = await sendAction(row.id);
      setBusyId(null);
      setNotice(result.ok ? { tone: "ok", text: `Application sent to ${row.emails[0]}.` } : { tone: "error", text: result.error });
    });
  }

  /** Job sites have no apply API: open the listing for the user to apply, and record it. */
  function applyOnSite(row: JobRow) {
    window.open(row.applyUrl || row.url, "_blank", "noopener");
    setNotice({ tone: "ok", text: `Opened ${sourceLabel(row.source)} so you can apply there. Marked as applied; use "Mark new" if you didn't.` });
    start(() => markAppliedOnSiteAction(row.id));
  }

  function bulk(kind: "send" | "skip" | "restore" | "delete") {
    setNotice(null);
    start(async () => {
      if (kind === "send") {
        const { sent, errors } = await bulkSendAction(ids);
        setNotice({
          tone: errors.length && !sent ? "error" : "ok",
          text: `Sent ${sent} application${sent === 1 ? "" : "s"}.${errors.length ? ` ${errors.length} not sent: ${errors.slice(0, 3).join(" · ")}` : ""}`,
        });
      } else if (kind === "delete") {
        await deletePostsAction(ids);
      } else {
        await setStatusAction(ids, kind === "skip" ? "SKIPPED" : "NEW");
      }
      setSelected(new Set());
    });
  }

  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
        <p className="font-semibold text-slate-900">No jobs here yet</p>
        <p className="mt-1 text-sm text-slate-500">New jobs appear here after each search. Try changing the filters.</p>
      </div>
    );
  }

  return (
    <div>
      {selected.size ? (
        <div
          className={cn(
            "z-30 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50/95 px-4 py-2.5 shadow-lg shadow-brand-900/5 backdrop-blur",
            // Phones: floating bar above the bottom tabs. Larger screens: sticky under the top bar.
            "max-md:fixed max-md:inset-x-3 max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-md:mb-0 max-md:shadow-xl",
            "md:sticky md:top-20",
          )}
        >
          <span className="mr-auto text-sm font-semibold text-brand-900 md:mr-2">{selected.size} selected</span>
          <Button variant="gradient" className="py-1.5" disabled={pending || !canSend} onClick={() => bulk("send")}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            <span className="max-sm:hidden">Send tailored resumes</span>
            <span className="sm:hidden">Send</span>
          </Button>
          <Button variant="secondary" className="py-1.5" disabled={pending} onClick={() => bulk("skip")} aria-label="Skip">
            <SkipForward className="size-4" /> <span className="max-sm:hidden">Skip</span>
          </Button>
          <Button variant="secondary" className="py-1.5" disabled={pending} onClick={() => bulk("restore")} aria-label="Mark new">
            <Undo2 className="size-4" /> <span className="max-sm:hidden">Mark new</span>
          </Button>
          <Button variant="ghost" className="py-1.5 text-red-600" disabled={pending} onClick={() => bulk("delete")} aria-label="Delete">
            <Trash2 className="size-4" /> <span className="max-sm:hidden">Delete</span>
          </Button>
        </div>
      ) : null}

      {notice ? (
        <p
          className={cn(
            "mb-3 rounded-xl px-4 py-2.5 text-sm ring-1",
            notice.tone === "ok" ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200",
          )}
        >
          {notice.text}
        </p>
      ) : null}

      {sendable.length ? (
        <label className="mb-3 inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
          <input type="checkbox" className="size-4 rounded accent-brand-600" checked={allSelected} onChange={toggleAll} />
          Select all {sendable.length} with a recruiter email
        </label>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {rows.map((r) => (
          <JobCard
            key={r.id}
            r={r}
            selected={selected.has(r.id)}
            onToggle={() => toggle(r.id)}
            canSend={canSend}
            busy={busyId === r.id}
            pending={pending}
            onSend={() => sendOne(r)}
            onApplySite={() => applyOnSite(r)}
          />
        ))}
      </ul>
    </div>
  );
}

function JobCard({
  r,
  selected,
  onToggle,
  canSend,
  busy,
  pending,
  onSend,
  onApplySite,
}: {
  r: JobRow;
  selected: boolean;
  onToggle: () => void;
  canSend: boolean;
  busy: boolean;
  pending: boolean;
  onSend: () => void;
  onApplySite: () => void;
}) {
  const [saved, setSaved] = useOptimistic(r.saved);
  const [, startSave] = useTransition();
  const done = r.status === "SENT" || r.status === "APPLIED";
  const canEmail = r.emails.length > 0 && r.status !== "SENT";
  const canApplySite = r.source !== "LINKEDIN" && Boolean(r.applyUrl || r.url) && r.status !== "APPLIED";
  const company = r.company || r.authorName || "Company";
  const score = r.matchScore;
  const scoreTone = score >= 70 ? "text-emerald-700 bg-emerald-50 ring-emerald-200" : score >= 40 ? "text-amber-700 bg-amber-50 ring-amber-200" : "text-slate-500 bg-slate-50 ring-slate-200";

  return (
    <li
      className={cn(
        "group relative flex flex-col rounded-2xl border bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift",
        selected ? "border-brand-400 ring-2 ring-brand-200" : "border-slate-200/80",
        done && "opacity-80",
      )}
    >
      {/* Header: logo, company, role, bookmark */}
      <div className="flex items-start gap-3.5">
        <div className="relative">
          <CompanyLogo name={company} src={r.logo} domain={r.companyDomain} size={52} />
          {canEmail || canApplySite ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label={selected ? `Unselect ${company}` : `Select ${company}`}
              aria-pressed={selected}
              className={cn(
                "absolute -left-2 -top-2 flex size-5 items-center justify-center rounded-full border-2 border-white shadow transition-all",
                selected ? "bg-brand-600 text-white" : "bg-slate-200 text-transparent opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100",
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </button>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[1.05rem] font-semibold leading-tight text-slate-900">{company}</p>
          <Link href={`/jobs/${r.id}`} className="mt-1 line-clamp-2 text-sm leading-snug text-slate-500 hover:text-brand-700">
            {r.jobTitle || r.content.slice(0, 80)}
          </Link>
        </div>
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save job"}
          aria-pressed={saved}
          onClick={() =>
            startSave(async () => {
              setSaved(!saved);
              await setSavedAction(r.id, !saved);
            })
          }
          className={cn("-mr-1 -mt-1 rounded-lg p-1.5 transition-colors", saved ? "text-brand-600" : "text-slate-800 hover:bg-slate-100")}
        >
          <Bookmark className={cn("size-[22px]", saved && "fill-current")} strokeWidth={2} />
        </button>
      </div>

      {/* Pay + match */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className={cn("flex items-center text-lg font-semibold tracking-tight", r.salary ? "text-slate-900" : "text-base font-medium text-slate-400")}>
          {r.salary ? (
            <>
              <IndianRupee className="size-[18px]" strokeWidth={2.5} />
              {r.salary.replace(/^₹\s?/, "")}
            </>
          ) : (
            "Salary not disclosed"
          )}
        </p>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ring-1", scoreTone)}>{score}% match</span>
      </div>

      {/* Facts */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-500">
        {r.location ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-4 shrink-0" /> <span className="truncate">{r.location}</span>
          </span>
        ) : null}
        {r.experience ? (
          <span className="flex items-center gap-1.5">
            <Briefcase className="size-4 shrink-0" /> {r.experience}
          </span>
        ) : null}
        {r.postedAgo ? (
          <span className="flex items-center gap-1.5">
            <Clock className="size-4 shrink-0" /> {r.postedAgo}
          </span>
        ) : null}
      </div>

      {/* Skills you match */}
      {r.matchedSkills.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.matchedSkills.slice(0, 4).map((sk) => (
            <span key={sk} className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
              {sk}
            </span>
          ))}
          {r.matchedSkills.length > 4 ? <span className="px-1 text-[11px] font-medium text-slate-400">+{r.matchedSkills.length - 4}</span> : null}
        </div>
      ) : null}

      {/* Recruiter contact */}
      {r.emails.length || r.phones.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.emails.slice(0, 1).map((e) => (
            <a key={e} href={`mailto:${e}`} className="flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200">
              <Mail className="size-3.5 shrink-0 text-slate-400" /> <span className="truncate">{e}</span>
            </a>
          ))}
          {r.phones.slice(0, 1).map((p) => (
            <a key={p} href={`tel:${p}`} className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100">
              <Phone className="size-3.5 shrink-0" /> {p}
            </a>
          ))}
        </div>
      ) : null}

      {/* Footer: where it was found + actions */}
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div className="min-w-0">
          <SourceLogo source={r.source} withLabel />
          <p className="mt-1 truncate text-xs text-slate-400">{r.postedDate ? `Posted ${r.postedDate}` : "Recently posted"}</p>
          {r.status !== "NEW" ? <StatusBadge status={r.status} /> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canEmail ? (
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend || pending}
              title={canSend ? "Email your tailored resume" : "Connect Gmail in Settings"}
              aria-label="Email tailored resume"
              className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white shadow-glow transition-transform hover:scale-105 disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </button>
          ) : canApplySite ? (
            <button
              type="button"
              onClick={onApplySite}
              title={`Apply on ${sourceLabel(r.source)}`}
              aria-label={`Apply on ${sourceLabel(r.source)}`}
              className="flex size-10 items-center justify-center rounded-full bg-slate-900 text-white transition-transform hover:scale-105"
            >
              <ExternalLink className="size-4" />
            </button>
          ) : null}
          <Link
            href={`/jobs/${r.id}`}
            className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white"
          >
            View Job
          </Link>
        </div>
      </div>
    </li>
  );
}
