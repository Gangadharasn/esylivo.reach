"use client";

import { Braces, Briefcase, CheckCircle2, FileText, Info, Loader2, PenLine, RotateCcw, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { Button } from "@/components/ui";
import { renderEmail, type EmailContext } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { saveEmailTemplateAction } from "./actions";

type Placeholder = { token: string; label: string };

// Grouped by where the value comes from, so the right one is quick to find.
const GROUPS: { title: string; icon: typeof Briefcase; items: Placeholder[] }[] = [
  {
    title: "From the job",
    icon: Briefcase,
    items: [
      { token: "{poster_first_name}", label: "Recruiter first name" },
      { token: "{job_title}", label: "Job title" },
      { token: "{company}", label: "Company" },
      { token: "{at_company}", label: "“ at Company”" },
      { token: "{found_on}", label: "Where it was posted" },
      { token: "{matched_skills}", label: "Skills it asks for" },
    ],
  },
  {
    title: "About you",
    icon: UserRound,
    items: [
      { token: "{profile_points}", label: "Point-wise summary" },
      { token: "{my_experience}", label: "“ with N+ years…”" },
      { token: "{current_ctc}", label: "Current CTC" },
      { token: "{expected_ctc}", label: "Expected CTC" },
      { token: "{notice_period}", label: "Notice period" },
    ],
  },
  {
    title: "Sign-off",
    icon: PenLine,
    items: [
      { token: "{my_name}", label: "Your name" },
      { token: "{my_phone}", label: "Your phone" },
      { token: "{my_linkedin}", label: "Your LinkedIn" },
    ],
  },
];

const TOKEN = /(\{\w+\})/g;
const KNOWN = new Set(GROUPS.flatMap((g) => g.items.map((i) => i.token)));

/** The text with each {placeholder} drawn as a soft orange pill (unknown ones in red). */
function highlight(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) =>
    i % 2 ? (
      <mark key={i} className={cn("rounded-[4px] text-transparent", KNOWN.has(part) ? "bg-brand-100/80" : "bg-red-100")}>
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

// Shared by the editor and the highlight layer behind it, so the two line up exactly.
const EDITOR_TEXT = "px-4 py-3.5 text-[15px] leading-7 whitespace-pre-wrap break-words";

export function EmailSetupForm({
  initialSubject,
  initialBody,
  defaultSubject,
  defaultBody,
  ctx,
  previewTo,
  previewIsSample,
  missing,
  ai,
}: {
  initialSubject: string;
  initialBody: string;
  defaultSubject: string;
  defaultBody: string;
  ctx: EmailContext;
  previewTo: string;
  previewIsSample: boolean;
  missing: string[];
  ai: boolean;
}) {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [saved, setSaved] = useState({ subject: initialSubject, body: initialBody });
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const lastField = useRef<"subject" | "body">("body");

  // The message box grows with its text (no inner scrollbar), so the highlight layer stays aligned.
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [body]);

  const insert = (token: string) => {
    const inSubject = lastField.current === "subject";
    const el = inSubject ? subjectRef.current : bodyRef.current;
    const value = inSubject ? subject : body;
    const set = inSubject ? setSubject : setBody;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    set(value.slice(0, s) + token + value.slice(e));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(s + token.length, s + token.length);
    });
  };

  const save = () =>
    start(async () => {
      const r = await saveEmailTemplateAction({ emailSubject: subject, emailBody: body });
      if ("ok" in r) {
        setSaved({ subject, body });
        setNotice({ tone: "ok", text: "Saved. New applications use this email." });
      } else setNotice({ tone: "error", text: r.error });
    });

  const dirty = subject !== saved.subject || body !== saved.body;
  const isDefault = subject === defaultSubject && body === defaultBody;
  const unknown = [...new Set([...`${subject}\n${body}`.matchAll(TOKEN)].map((m) => m[1]).filter((t) => !KNOWN.has(t)))];
  const words = renderEmail(body, ctx).split(/\s+/).filter(Boolean).length;
  const fileName = `${ctx.myName.replace(/\s+/g, "_") || "Your"}_Resume.pdf`;
  const initials = ctx.myName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "Me";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <section className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
          {/* Subject */}
          <div className="border-b border-slate-100 px-5 pb-4 pt-5">
            <label htmlFor="subject" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Subject
            </label>
            <input
              id="subject"
              ref={subjectRef}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onFocus={() => (lastField.current = "subject")}
              className="mt-1.5 w-full rounded-xl bg-slate-50 px-4 py-3 text-[15px] font-medium text-slate-900 ring-1 ring-slate-200 outline-none transition focus:bg-white focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Message, with placeholders highlighted behind the text */}
          <div className="px-5 pt-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="body" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Message
              </label>
              <span className="text-xs tabular-nums text-slate-400">≈ {words} words when sent</span>
            </div>
            <div className="relative mt-1.5 rounded-xl bg-slate-50 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500">
              <div aria-hidden className={cn(EDITOR_TEXT, "pointer-events-none absolute inset-0 text-transparent")}>
                {highlight(body)}
                {"\n"}
              </div>
              <textarea
                id="body"
                ref={bodyRef}
                value={body}
                rows={10}
                spellCheck
                onChange={(e) => setBody(e.target.value)}
                onFocus={() => (lastField.current = "body")}
                className={cn(EDITOR_TEXT, "relative block min-h-72 w-full resize-none overflow-hidden bg-transparent text-slate-800 caret-brand-600 outline-none")}
              />
            </div>
            {unknown.length ? (
              <p className="mt-2 text-xs text-red-600">
                {unknown.join(", ")} {unknown.length === 1 ? "isn't a placeholder" : "aren't placeholders"}, so it&apos;s sent as typed.
              </p>
            ) : null}
          </div>

          {/* Placeholders */}
          <div className="px-5 pb-5 pt-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Braces className="size-3.5" /> Insert a placeholder
              <span className="font-normal normal-case tracking-normal text-slate-400">· goes where your cursor is</span>
            </p>
            <div className="mt-3 space-y-3">
              {GROUPS.map(({ title, icon: Icon, items }) => (
                <div key={title} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <p className="flex w-28 shrink-0 items-center gap-1.5 pt-1.5 text-xs font-medium text-slate-500">
                    <Icon className="size-3.5 text-slate-400" /> {title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((p) => {
                      const used = `${subject}\n${body}`.includes(p.token);
                      return (
                        <button
                          key={p.token}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => insert(p.token)}
                          title={`Inserts ${p.token}`}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 transition-colors",
                            used
                              ? "bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100"
                              : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300",
                          )}
                        >
                          {used ? <CheckCircle2 className="size-3 text-brand-600" /> : <span className="text-slate-400">+</span>}
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save bar */}
          <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-slate-100 bg-white/95 px-5 py-3.5 backdrop-blur">
            <Button variant="gradient" onClick={save} disabled={pending || !dirty}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null} Save email
            </Button>
            <Button
              variant="ghost"
              disabled={isDefault}
              onClick={() => {
                setSubject(defaultSubject);
                setBody(defaultBody);
              }}
            >
              <RotateCcw className="size-4" /> Reset to default
            </Button>
            <span className="ml-auto text-sm" aria-live="polite">
              {dirty ? (
                <span className="flex items-center gap-1.5 text-amber-700">
                  <span className="size-1.5 rounded-full bg-amber-500" /> Unsaved changes
                </span>
              ) : notice ? (
                <span className={notice.tone === "ok" ? "text-emerald-700" : "text-red-600"}>{notice.text}</span>
              ) : (
                <span className="flex items-center gap-1.5 text-slate-400">
                  <CheckCircle2 className="size-4" /> All changes saved
                </span>
              )}
            </span>
          </div>
        </section>

        {missing.length ? (
          <p className="flex gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              Add your <strong>{missing.join(", ")}</strong> in{" "}
              <Link href="/profile" className="font-semibold underline">
                Profile
              </Link>{" "}
              to include them in the point-wise summary. Empty ones are simply left out.
            </span>
          </p>
        ) : null}
        {ai ? (
          <p className="flex gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-500" />
            <span>
              With the default email, auto-apply lets AI write each email from the job description (keeping your summary points). If you customise it
              here, your version is always used.
            </span>
          </p>
        ) : null}
      </div>

      {/* Live preview, drawn like a mail client */}
      <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <section className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Live preview
            </p>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
              {previewIsSample ? "Sample job" : "One of your jobs"}
            </span>
          </div>

          <div className="px-5 pb-5 pt-5 sm:px-6">
            <h2 className="text-lg font-semibold leading-snug text-slate-900">{renderEmail(subject, ctx) || <span className="text-slate-400">(no subject)</span>}</h2>

            <div className="mt-4 flex items-center gap-3 border-b border-slate-100 pb-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-semibold text-white">
                {initials}
              </span>
              <div className="min-w-0 text-sm">
                <p className="truncate font-semibold text-slate-900">{ctx.myName || "You"}</p>
                <p className="truncate text-slate-500">
                  to <span className="text-slate-700">{previewTo}</span>
                </p>
              </div>
              <span className="ml-auto shrink-0 text-xs text-slate-400">now</span>
            </div>

            <div className="whitespace-pre-wrap break-words py-5 text-[15px] leading-7 text-slate-700">{renderEmail(body, ctx)}</div>

            <div className="flex items-center gap-3 rounded-2xl p-3 ring-1 ring-slate-200">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <FileText className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{fileName}</p>
                <p className="text-xs text-slate-500">PDF · tailored to this job</p>
              </div>
              <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">Attached</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
