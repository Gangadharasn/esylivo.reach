"use client";

import { Briefcase, GraduationCap, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setCareerStageAction } from "@/app/(app)/jobs/actions";
import { Button, Input } from "@/components/ui";
import { CAREER_STAGES, STAGE_INFO, type CareerStage } from "@/lib/career";
import { cn } from "@/lib/utils";

const ICONS: Record<CareerStage, typeof Briefcase> = { STUDENT: GraduationCap, FRESHER: Sparkles, EXPERIENCED: Briefcase };

// What changes for each choice, in one line.
const EFFECT: Record<CareerStage, string> = {
  STUDENT: "Internships for your course, a resume that leads with your education, and emails that say you're a student.",
  FRESHER: "Fresher and entry-level jobs, a projects-first resume, and emails that say you can join immediately.",
  EXPERIENCED: "Jobs for your job title, skills and years of experience.",
};

/**
 * First popup for anyone who hasn't said whether they're a student, a fresher or experienced.
 * One click; it can be changed later in the job search settings.
 */
export function StagePicker({
  course: initialCourse = "",
  title: initialTitle = "",
}: {
  /** From an imported resume, when there is one. */
  course?: string;
  /** Experienced: their own keywords, or the profile headline, to start from. */
  title?: string;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<CareerStage | null>(null);
  const [availableFrom, setAvailableFrom] = useState("");
  const [course, setCourse] = useState(initialCourse);
  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  const save = () =>
    start(async () => {
      if (!stage) return setError("Choose one option.");
      const r = await setCareerStageAction(stage, availableFrom, course, stage === "EXPERIENCED" ? title : "");
      if ("error" in r && r.error) return setError(r.error);
      setClosed(true);
      router.refresh();
    });

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-title"
    >
      <div className="relative w-full max-w-lg animate-fade-up overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="h-1.5 bg-gradient-to-r from-brand-600 via-brand-500 to-amber-400" />
        <div className="p-6 sm:p-8">
          <h2 id="stage-title" className="text-xl font-bold tracking-tight text-slate-900">
            Which describes you?
          </h2>
          <p className="mt-1 text-sm text-slate-500">We use this to find the right openings and to write your resume and emails.</p>

          <div className="mt-5 grid gap-2.5" role="radiogroup" aria-label="Career stage">
            {CAREER_STAGES.map((key) => {
              const Icon = ICONS[key];
              const active = stage === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setStage(key);
                    setError(null);
                  }}
                  className={cn(
                    "flex items-start gap-3.5 rounded-2xl p-4 text-left ring-1 transition-all",
                    active ? "bg-brand-50 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50 hover:ring-slate-300",
                  )}
                >
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-900">{STAGE_INFO[key].label}</span>
                    <span className="block text-sm text-slate-500">{STAGE_INFO[key].hint}</span>
                    {active ? <span className="mt-1 block text-xs text-brand-700">{EFFECT[key]}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>

          {stage === "EXPERIENCED" ? (
            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Job title you're looking for</span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Backend Developer" maxLength={120} />
              <span className="mt-1 block text-xs text-slate-500">We search for this. Add more titles later in search settings.</span>
            </label>
          ) : null}

          {stage === "STUDENT" || stage === "FRESHER" ? (
            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">{stage === "STUDENT" ? "Your course" : "Your degree"}</span>
              <Input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="B.Tech Computer Science" maxLength={150} />
              <span className="mt-1 block text-xs text-slate-500">
                {initialCourse ? "From your resume. " : ""}We find {stage === "STUDENT" ? "internships" : "jobs"} for your course, no keywords needed.{stage === "FRESHER" ? " You can add keywords later if you want." : ""}
              </span>
            </label>
          ) : null}

          {stage === "STUDENT" ? (
            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Available for an internship from (optional)</span>
              <Input value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} placeholder="May 2027, or Immediately" maxLength={40} />
            </label>
          ) : null}

          {error ? <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-200">{error}</p> : null}

          <Button variant="gradient" className="mt-5 w-full justify-center" disabled={!stage || pending} onClick={save}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} Continue
          </Button>
          <p className="mt-2 text-center text-xs text-slate-400">You can change this any time in job search settings.</p>
        </div>
      </div>
    </div>
  );
}
