"use client";

import { ArrowLeft, CheckCircle2, FileUp, Loader2, PenLine, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { finishOnboardingAction, importLinkedinAction, importResumeAction } from "@/app/(app)/profile/actions";
import { Button, Input } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "choose" | "resume" | "linkedin";

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center justify-center rounded-md bg-[#0A66C2] font-bold text-white", className)} style={{ fontFamily: "Arial, sans-serif" }}>
      in
    </span>
  );
}

/**
 * Three ways to fill in a profile: upload an existing resume, import a LinkedIn profile,
 * or type it in. Used as the first-login popup and on the Profile page.
 */
export function ProfileImport({ variant }: { variant: "modal" | "inline" }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("choose");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [url, setUrl] = useState("");

  if (closed) return null;

  const finish = (summary: string) => {
    setDone(summary);
    router.push("/profile?imported=1");
    router.refresh();
    if (variant === "modal") setTimeout(() => setClosed(true), 1800);
  };

  const uploadResume = () =>
    start(async () => {
      setError(null);
      const file = fileRef.current?.files?.[0];
      if (!file) return setError("Choose your resume PDF first.");
      const fd = new FormData();
      fd.set("file", file);
      const r = await importResumeAction(fd);
      if (r.ok) finish(r.summary);
      else setError(r.error);
    });

  const importLinkedin = () =>
    start(async () => {
      setError(null);
      const r = await importLinkedinAction(url);
      if (r.ok) finish(r.summary);
      else setError(r.error);
    });

  const manual = () =>
    start(async () => {
      await finishOnboardingAction();
      setClosed(true);
      router.push("/profile");
    });

  const body = (
    <div className={cn(variant === "modal" ? "p-6 sm:p-8" : "p-5")}>
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <CheckCircle2 className="size-12 text-emerald-500" />
          <p className="mt-3 text-lg font-bold text-slate-900">Profile imported</p>
          <p className="mt-1 max-w-sm text-sm text-slate-500">{done}</p>
        </div>
      ) : mode === "choose" ? (
        <>
          {variant === "modal" ? (
            <>
              <p className="text-sm font-semibold text-brand-600">Welcome to Esylivo JobHunt 👋</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">How do you want to set up your profile?</h2>
              <p className="mt-1.5 text-sm text-slate-500">Your profile builds a tailored resume for every job. Import it in seconds, or type it in.</p>
            </>
          ) : null}
          <div className={cn("grid gap-3", variant === "modal" ? "mt-6" : "sm:grid-cols-3")}>
            <Choice
              icon={<span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><FileUp className="size-5" /></span>}
              title="Upload my resume"
              body="PDF. We read your details, skills, experience and education."
              badge="Fastest"
              onClick={() => setMode("resume")}
            />
            <Choice
              icon={<LinkedinIcon className="size-11 text-base" />}
              title="Import from LinkedIn"
              body="Paste your public profile link, or upload LinkedIn's PDF."
              onClick={() => setMode("linkedin")}
            />
            <Choice
              icon={<span className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><PenLine className="size-5" /></span>}
              title="Fill in manually"
              body="Type your details step by step."
              onClick={manual}
              busy={pending}
            />
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => (setMode("choose"), setError(null))} className="mb-4 flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="size-4" /> Back
          </button>
          {mode === "resume" ? (
            <div>
              <h3 className="text-lg font-bold text-slate-900">Upload your resume</h3>
              <p className="mt-1 text-sm text-slate-500">PDF up to 5 MB. You can review and edit everything afterwards.</p>
              <label
                className={cn(
                  "mt-4 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors",
                  fileName ? "border-brand-300 bg-brand-50/50" : "border-slate-200 hover:border-brand-300 hover:bg-slate-50",
                )}
              >
                <FileUp className="size-8 text-brand-500" />
                <span className="mt-2 text-sm font-semibold text-slate-800">{fileName || "Choose a PDF"}</span>
                <span className="text-xs text-slate-500">{fileName ? "Click to change" : "or drag it here"}</span>
                <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
              </label>
              <Button variant="gradient" className="mt-4 w-full" onClick={uploadResume} disabled={pending || !fileName}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />} {pending ? "Reading your resume…" : "Import resume"}
              </Button>
            </div>
          ) : (
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <LinkedinIcon className="size-6 text-[11px]" /> Import from LinkedIn
              </h3>
              <p className="mt-1 text-sm text-slate-500">Paste your profile link. Your profile must be public. Takes about 20 seconds.</p>
              <Input className="mt-4" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.linkedin.com/in/your-name" inputMode="url" />
              <Button variant="gradient" className="mt-3 w-full" onClick={importLinkedin} disabled={pending || !url.trim()}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : null} {pending ? "Importing from LinkedIn…" : "Import profile"}
              </Button>
              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                <strong className="text-slate-700">Profile is private?</strong> On LinkedIn open your profile → <strong>More</strong> →{" "}
                <strong>Save to PDF</strong>, then{" "}
                <button type="button" className="font-semibold text-brand-600 underline" onClick={() => setMode("resume")}>
                  upload that PDF
                </button>
                .
              </p>
            </div>
          )}
          {error ? <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-200">{error}</p> : null}
        </>
      )}
    </div>
  );

  if (variant === "inline") return body;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Set up your profile">
      <div className="relative w-full max-w-lg animate-fade-up overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="h-1.5 bg-gradient-to-r from-brand-600 via-fuchsia-500 to-pink-500" />
        {!done ? (
          <button type="button" onClick={manual} aria-label="Close" className="absolute right-4 top-5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="size-5" />
          </button>
        ) : null}
        {body}
      </div>
    </div>
  );
}

function Choice({ icon, title, body, badge, onClick, busy }: { icon: React.ReactNode; title: string; body: string; badge?: string; onClick: () => void; busy?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="group flex items-center gap-4 rounded-2xl p-4 text-left ring-1 ring-slate-200 transition-all hover:bg-brand-50/40 hover:ring-brand-300 disabled:opacity-60"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-semibold text-slate-900">
          {title}
          {badge ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">{badge}</span> : null}
        </span>
        <span className="mt-0.5 block text-sm text-slate-500">{body}</span>
      </span>
      {busy ? <Loader2 className="size-4 animate-spin text-slate-400" /> : <span className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600">→</span>}
    </button>
  );
}
