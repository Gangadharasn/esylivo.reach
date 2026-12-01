"use client";

import { Loader2, Mail, Paperclip, RotateCcw, Save, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";

import { Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import { renderEmail, type EmailContext } from "@/lib/templates";

import { saveEmailTemplateAction } from "./actions";

const PLACEHOLDERS: { token: string; label: string }[] = [
  { token: "{profile_points}", label: "Point-wise summary" },
  { token: "{poster_first_name}", label: "Recruiter first name" },
  { token: "{job_title}", label: "Job title" },
  { token: "{company}", label: "Company" },
  { token: "{at_company}", label: "“ at Company”" },
  { token: "{found_on}", label: "Where it was posted" },
  { token: "{matched_skills}", label: "Skills the job asks for" },
  { token: "{my_experience}", label: "“ with N+ years…”" },
  { token: "{current_ctc}", label: "Current CTC" },
  { token: "{expected_ctc}", label: "Expected CTC" },
  { token: "{notice_period}", label: "Notice period" },
  { token: "{my_name}", label: "Your name" },
  { token: "{my_phone}", label: "Your phone" },
  { token: "{my_linkedin}", label: "Your LinkedIn" },
];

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
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const insert = (token: string) => {
    const el = bodyRef.current;
    if (!el) return setBody((b) => `${b}${token}`);
    const { selectionStart: s, selectionEnd: e } = el;
    const next = body.slice(0, s) + token + body.slice(e);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + token.length, s + token.length);
    });
  };

  const save = () =>
    start(async () => {
      const r = await saveEmailTemplateAction({ emailSubject: subject, emailBody: body });
      setNotice("ok" in r ? { tone: "ok", text: "Saved. New applications use this email." } : { tone: "error", text: r.error });
    });

  const isDefault = subject === defaultSubject && body === defaultBody;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Card>
          <CardHeader title="Your application email" description="Click a placeholder to insert it where your cursor is." action={<Mail className="size-5 text-brand-500" />} />
          <div className="space-y-4 p-5">
            <Field label="Subject" htmlFor="subject">
              <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </Field>
            <Field label="Message" htmlFor="body" hint="Keep {profile_points} to list your experience, skills, CTC and notice period point by point.">
              <Textarea id="body" ref={bodyRef} value={body} onChange={(e) => setBody(e.target.value)} className="min-h-80 font-mono text-[13px] leading-relaxed" />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map((p) => (
                <button
                  key={p.token}
                  type="button"
                  onClick={() => insert(p.token)}
                  title={p.token}
                  className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100"
                >
                  + {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Button variant="gradient" onClick={save} disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save email
              </Button>
              <Button
                variant="ghost"
                disabled={isDefault}
                onClick={() => {
                  setSubject(defaultSubject);
                  setBody(defaultBody);
                }}
              >
                <RotateCcw className="size-4" /> Use default
              </Button>
              {notice ? <span className={notice.tone === "ok" ? "text-sm text-emerald-700" : "text-sm text-red-600"}>{notice.text}</span> : null}
            </div>
          </div>
        </Card>

        {missing.length ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            Add your <strong>{missing.join(", ")}</strong> in{" "}
            <Link href="/profile" className="font-semibold underline">
              Profile
            </Link>{" "}
            to include them in the point-wise summary. Empty ones are simply left out.
          </p>
        ) : null}
        {ai ? (
          <p className="flex gap-2 rounded-xl bg-fuchsia-50 px-4 py-3 text-sm text-fuchsia-900 ring-1 ring-fuchsia-100">
            <Sparkles className="mt-0.5 size-4 shrink-0" />
            <span>
              With the default email, auto-apply lets AI write each email from the job description (keeping your summary points). If you customise
              it here, your version is always used.
            </span>
          </p>
        ) : null}
      </div>

      {/* Live preview */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-red-300" />
            <span className="size-2.5 rounded-full bg-amber-300" />
            <span className="size-2.5 rounded-full bg-emerald-300" />
            <span className="ml-2 text-xs font-semibold text-slate-500">Live preview{previewIsSample ? " · sample job" : " · one of your jobs"}</span>
          </div>
          <div className="space-y-3 px-5 py-4 text-sm">
            <p className="border-b border-slate-100 pb-2 text-slate-500">
              To <span className="font-medium text-slate-800">{previewTo}</span>
            </p>
            <p className="border-b border-slate-100 pb-2 font-semibold text-slate-900">{renderEmail(subject, ctx) || "(no subject)"}</p>
            <div className="whitespace-pre-wrap leading-relaxed text-slate-700">{renderEmail(body, ctx)}</div>
            <div className="flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs ring-1 ring-brand-100">
              <Paperclip className="size-3.5 text-brand-600" />
              <span className="font-semibold text-brand-800">{ctx.myName.replace(/\s+/g, "_") || "Your"}_Resume.pdf</span>
              <span className="ml-auto text-brand-500">tailored to this job</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
