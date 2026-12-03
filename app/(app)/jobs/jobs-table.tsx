"use client";

import { Bookmark, Briefcase, Check, ExternalLink, X, Loader2, Mail, MoreVertical, Phone, Send, SquareArrowOutUpRight, SkipForward, SlidersHorizontal, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";

import { StatusBadge } from "@/components/badges";
import { CompanyLogo } from "@/components/company-logo";
import { SourceLogo } from "@/components/source-logo";
import { TechChip } from "@/components/tech-chip";
import { Button } from "@/components/ui";
import { sourceLabel } from "@/lib/sources";
import { cn } from "@/lib/utils";

import { bulkSendAction, deletePostsAction, markAppliedOnSiteAction, sendAction, setSavedAction, setStatusAction } from "./actions";
import { OPEN_SEARCH_SETTINGS } from "./search-drawer";

export type JobRow = {
  id: string;
  source: string;
  url: string;
  applyUrl: string;
  /** Hiring company (from the listing, the poster's headline or their work email). */
  company: string;
  /** Company website domain for the logo, when known. */
  companyDomain: string;
  /** False when "company" is really the LinkedIn poster's name: don't look up a logo for it. */
  companyLookup: boolean;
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

  /** "Not interested": hides the job (it moves to the Skipped tab). */
  function skip(row: JobRow) {
    setNotice({ tone: "ok", text: `Hidden "${row.jobTitle || row.company || "job"}". It's in the Skipped tab if you change your mind.` });
    start(() => setStatusAction([row.id], "SKIPPED"));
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
        <p className="mt-1 text-sm text-slate-500">New jobs appear here after each search. Set what to look for, or try changing the filters.</p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_SETTINGS))}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
        >
          <SlidersHorizontal className="size-4" /> Set up job search
        </button>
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

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
            onSkip={() => skip(r)}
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
  onSkip,
}: {
  r: JobRow;
  selected: boolean;
  onToggle: () => void;
  canSend: boolean;
  busy: boolean;
  pending: boolean;
  onSend: () => void;
  onApplySite: () => void;
  onSkip: () => void;
}) {
  const done = r.status === "SENT" || r.status === "APPLIED";
  const canEmail = r.emails.length > 0 && r.status !== "SENT";
  const canApplySite = r.source !== "LINKEDIN" && Boolean(r.applyUrl || r.url) && r.status !== "APPLIED";
  const company = r.company || r.authorName || "Company";
  const score = r.matchScore;
  const scoreTone = score >= 70 ? "bg-emerald-50 text-emerald-700" : score >= 40 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500";

  return (
    <li
      className={cn(
        "group relative flex min-w-0 flex-col rounded-2xl bg-white p-5 ring-1 transition-all hover:-translate-y-0.5 hover:shadow-lift has-[[aria-expanded=true]]:z-30",
        selected ? "ring-2 ring-brand-400" : "ring-slate-200/80",
        done && "opacity-80",
      )}
    >
      {/* Top: logo (with select), match and the ⋮ menu */}
      <div className="flex items-start justify-between gap-3">
        <div className="relative">
          <CompanyLogo name={company} src={r.logo} domain={r.companyDomain} lookup={r.companyLookup} size={44} className="rounded-xl ring-1 ring-slate-200" />
          {/* Where the job was found, as a small badge on the logo's corner. */}
          <span className="absolute -bottom-1.5 -right-1.5 flex" title={`Found on ${sourceLabel(r.source)}`}>
            <SourceLogo source={r.source} size={16} />
          </span>
          {canEmail || canApplySite ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label={selected ? `Unselect ${company}` : `Select ${company}`}
              aria-pressed={selected}
              className={cn(
                "absolute -left-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-white shadow transition-all",
                selected ? "bg-brand-600 text-white" : "bg-slate-200 text-transparent opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100",
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </button>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className={cn("whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold tabular-nums", scoreTone)} title="How many of the skills this job asks for you have">
            {score}% match
          </span>
          <CardMenu r={r} canEmail={canEmail} canApplySite={canApplySite} canSend={canSend} pending={pending} busy={busy} onSend={onSend} onApplySite={onApplySite} />
        </div>
      </div>

      {/* Company, age, title */}
      <p className="mt-4 flex min-w-0 items-center gap-2 text-sm">
        <span className="truncate font-medium text-slate-900">{company}</span>
        {r.postedAgo ? <span className="shrink-0 text-xs text-slate-400">{r.postedAgo}</span> : null}
        {r.status !== "NEW" ? <StatusBadge status={r.status} /> : null}
      </p>
      <Link href={`/jobs/${r.id}`} className="mt-1 line-clamp-2 text-xl font-medium leading-snug tracking-tight text-slate-900 hover:text-brand-700">
        {r.jobTitle || r.content.slice(0, 80)}
      </Link>

      {r.experience ? (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
          <Briefcase className="size-3.5 shrink-0" /> {r.experience}
        </p>
      ) : null}

      {/* A taste of the description, so you can judge the job before opening it */}
      {r.content ? <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{snippet(r.content, [r.jobTitle, company])}</p> : null}

      {/* Your skills that this job asks for */}
      {r.matchedSkills.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium">
          {r.matchedSkills.slice(0, 4).map((sk) => (
            <TechChip key={sk} skill={sk} />
          ))}
        </div>
      ) : null}

      {/* Recruiter contact, when the listing has one */}
      {r.emails.length || r.phones.length ? (
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
          {r.emails.slice(0, 1).map((e) => (
            <a key={e} href={`mailto:${e}`} className="flex min-w-0 max-w-full items-center gap-1 hover:text-slate-900">
              <Mail className="size-3.5 shrink-0" /> <span className="truncate">{e}</span>
            </a>
          ))}
          {r.phones.slice(0, 1).map((p) => (
            <a key={p} href={`tel:${p}`} className="flex items-center gap-1 hover:text-slate-900">
              <Phone className="size-3.5 shrink-0" /> {p}
            </a>
          ))}
        </div>
      ) : null}

      {/* Footer: pay and place, then the main action */}
      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-0">
            <p className={cn("truncate text-sm font-semibold", r.salary ? "text-slate-900" : "text-slate-400")}>{r.salary || "Salary not disclosed"}</p>
            <p className="truncate text-xs text-slate-500">{r.location || "Location not listed"}</p>
          </div>
          {/* The one thing to do with this job, right on the card: no menu to find. */}
          <div className="flex shrink-0 items-center gap-1">
            {!done ? (
              <button
                type="button"
                onClick={onSkip}
                disabled={pending}
                title="Not interested: hide this job"
                aria-label={`Not interested in ${company}`}
                className="flex size-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            ) : null}
            <SaveToggle id={r.id} saved={r.saved} label={company} />
            {canEmail && canSend ? (
              <button
                type="button"
                onClick={onSend}
                disabled={pending}
                title={`Email your tailored resume to ${r.emails[0]}`}
                className={PRIMARY}
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send resume
              </button>
            ) : canApplySite ? (
              <button type="button" onClick={onApplySite} title={`Opens ${sourceLabel(r.source)} so you can apply there`} className={PRIMARY}>
                Apply on {sourceLabel(r.source)} <ExternalLink className="size-3.5" />
              </button>
            ) : (
              <Link href={`/jobs/${r.id}`} className={PRIMARY}>
                {done ? "View" : "Apply"}
              </Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

const PRIMARY =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60";

/** Bookmark on the card: one tap to save a job for later (the Saved tab). */
function SaveToggle({ id, saved: initial, label }: { id: string; saved: boolean; label: string }) {
  const [saved, setSaved] = useOptimistic(initial);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() =>
        start(async () => {
          setSaved(!saved);
          await setSavedAction(id, !saved);
        })
      }
      aria-pressed={saved}
      title={saved ? "Saved: tap to remove" : "Save for later"}
      aria-label={saved ? `Remove ${label} from saved` : `Save ${label}`}
      className="flex size-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
    >
      <Bookmark className={cn("size-4", saved && "fill-current text-brand-600")} />
    </button>
  );
}

/** The ⋮ menu on a job card: apply on the job site, open the listing, email the recruiter. */
function CardMenu({
  r,
  canEmail,
  canApplySite,
  canSend,
  pending,
  busy,
  onSend,
  onApplySite,
}: {
  r: JobRow;
  canEmail: boolean;
  canApplySite: boolean;
  canSend: boolean;
  pending: boolean;
  busy: boolean;
  onSend: () => void;
  onApplySite: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const site = sourceLabel(r.source);
  const listing = r.url || r.applyUrl;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50";
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn("flex size-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900", open && "bg-slate-100 text-slate-900")}
      >
        <MoreVertical className="size-4" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-8 z-20 w-56 overflow-hidden rounded-xl bg-white py-1 shadow-lift ring-1 ring-slate-200">
          {canApplySite ? (
            <button type="button" role="menuitem" className={item} onClick={pick(onApplySite)}>
              <ExternalLink className="size-4 text-slate-400" /> Apply on {site}
            </button>
          ) : null}
          {listing ? (
            <a role="menuitem" href={listing} target="_blank" rel="noreferrer" className={item} onClick={() => setOpen(false)}>
              <SquareArrowOutUpRight className="size-4 text-slate-400" /> View original listing
            </a>
          ) : null}
          {canEmail ? (
            <button type="button" role="menuitem" className={item} disabled={!canSend || pending} onClick={pick(onSend)} title={canSend ? undefined : "Connect Gmail in Settings first"}>
              {busy ? <Loader2 className="size-4 animate-spin text-slate-400" /> : <Send className="size-4 text-slate-400" />} Email tailored resume
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The first lines of a job description as plain text for a card preview: markdown and bullet
 * symbols removed, whitespace collapsed, and a leading job title or company name skipped.
 */
function snippet(content: string, repeats: string[]) {
  let text = content
    .replace(/[*_#`>|]+/g, " ")
    .replace(/^[\s•·▪◦‣-]+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  // Skip a leading copy of the title or company name, which the card already shows above.
  for (const r of repeats) {
    const t = r.trim().toLowerCase();
    if (t && text.toLowerCase().startsWith(t)) text = text.slice(t.length).replace(/^[\s:–—|-]+/, "");
  }
  return text.slice(0, 320);
}
