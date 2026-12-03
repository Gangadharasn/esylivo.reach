"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { SubmitButton } from "@/components/submit-button";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { POSTED_LABELS, POSTED_LIMITS } from "@/lib/apify";
import { CAREER_STAGES, careerStage, courseKeywords, STAGE_INFO, stageKeyword } from "@/lib/career";
import { SOURCE_KEYS, SOURCES } from "@/lib/sources";
import { cn } from "@/lib/utils";

import { savePreferencesAction } from "./actions";

export type Prefs = {
  jobKeywords: string;
  suggested: string;
  jobLocation: string;
  postedLimit: string;
  postsPerQuery: number;
  jobsOnly: boolean;
  autoSearch: boolean;
  careerStage: string;
  availableFrom: string;
  /** Latest education entry's degree; students and freshers are searched by it. */
  course: string;
  jobSources: string[];
  costEstimate: string;
  credits: string;
};

/**
 * Search preferences. `section` shows it as an always-open card (the Settings page), `bare` as just the
 * form for a panel with its own heading (the Jobs page drawer); otherwise it folds.
 */
export function PreferencesForm({
  p,
  openByDefault = false,
  section = false,
  bare = false,
  onSearchStarted,
}: {
  p: Prefs;
  openByDefault?: boolean;
  section?: boolean;
  bare?: boolean;
  /** Called once a save has started a search (the drawer closes so the progress bar shows). */
  onSearchStarted?: () => void;
}) {
  const [open, setOpen] = useState(openByDefault || section || bare);
  const [state, action] = useActionState(savePreferencesAction, undefined);
  useEffect(() => {
    if (state?.saved && state.search?.started) onSearchStarted?.();
  }, [state, onSearchStarted]);

  if (bare) {
    return <PrefsFields p={p} action={action} state={state} className="space-y-4 p-5" narrow />;
  }

  return (
    <div id={section ? "search" : undefined} className={cn("scroll-mt-24 bg-white ring-1 ring-slate-200", section ? "rounded-2xl shadow-card" : "rounded-xl")}>
      {section ? (
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold tracking-tight text-slate-900">Job search</h2>
            <p className="mt-0.5 text-sm text-slate-500">What to look for, where, and how often. Saving starts a new search.</p>
          </div>
          <SlidersHorizontal className="size-5 text-brand-500" />
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-3 text-left">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <SlidersHorizontal className="size-4 text-brand-600" /> What jobs should we look for?
          </span>
          <ChevronDown className={cn("size-4 text-slate-400 transition-transform", open && "rotate-180")} />
        </button>
      )}
      {open ? (
        <PrefsFields p={p} action={action} state={state} className={cn("space-y-4 p-4", section ? "sm:p-5" : "border-t border-slate-100")} />
      ) : null}
    </div>
  );
}

type PrefsState = Awaited<ReturnType<typeof savePreferencesAction>>;

/** The preference fields and save button, shared by the folding card, the Settings section and the drawer. */
function PrefsFields({
  p,
  action,
  state,
  className,
  narrow = false,
}: {
  p: Prefs;
  action: (formData: FormData) => void;
  state: PrefsState;
  className: string;
  narrow?: boolean;
}) {
  const e = state?.errors ?? {};
  // The radios are uncontrolled (defaultChecked) because React resets a form after its action
  // runs: controlled radios went back to the value from page load while this state kept the new
  // one, so the dot and the saved mode disagreed. `stage` follows the saved value and the reset.
  const saved = careerStage(p.careerStage);
  const [stage, setStage] = useState(saved);
  useEffect(() => setStage(saved), [saved]);
  // Live "we'll search" preview under the course box (the input itself stays uncontrolled).
  const [course, setCourse] = useState(p.course);
  useEffect(() => setCourse(p.course), [p.course]);
  const coursePreview = courseKeywords(course);
  return (
    <form
      action={action}
      className={className}
      onReset={() => {
        setStage(saved);
        setCourse(p.course);
      }}
    >
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">I am a</legend>
        <div className={cn("grid gap-2", narrow ? "grid-cols-3" : "grid-cols-3 sm:max-w-xl")}>
          {CAREER_STAGES.map((key) => (
            <label
              key={key}
              title={STAGE_INFO[key].hint}
              className="flex cursor-pointer flex-col rounded-lg px-3 py-2 ring-1 ring-slate-200 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-300"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-slate-900">
                <input type="radio" name="careerStage" value={key} defaultChecked={saved === key} onChange={() => setStage(key)} className="size-4" />
                {STAGE_INFO[key].label}
              </span>
              <span className="mt-0.5 text-xs leading-snug text-slate-500 max-sm:hidden">{STAGE_INFO[key].hint}</span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {stage === "STUDENT"
            ? "We search internships for your course and hide jobs that ask for work experience."
            : stage === "FRESHER"
              ? "We search fresher and entry-level jobs for your course and hide ones asking for 2+ years."
              : "We search jobs for the titles you enter below."}
        </p>
      </fieldset>

      {/* Students and freshers: the course decides the search. Experienced: keywords do. */}
      {stage !== "EXPERIENCED" ? (
        <Field
          label={stage === "STUDENT" ? "Your course" : "Your degree"}
          htmlFor="course"
          error={e.course}
          hint={
            coursePreview.length
              ? `We'll search: ${coursePreview.map((k) => stageKeyword(k, stage)).join(" · ")}`
              : "Like “B.Tech Computer Science”, “BCA” or “B.Com”."
          }
        >
          <Input
            id="course"
            name="course"
            required
            defaultValue={p.course}
            onChange={(ev) => setCourse(ev.target.value)}
            placeholder="B.Tech Computer Science"
            maxLength={150}
          />
        </Field>
      ) : null}
      {stage === "STUDENT" ? (
        <Field label="Available for an internship from (optional)" htmlFor="availableFrom" hint="Shown to recruiters, e.g. “May 2027” or “Immediately”.">
          <Input id="availableFrom" name="availableFrom" defaultValue={p.availableFrom} placeholder="May 2027" />
        </Field>
      ) : (
        <input type="hidden" name="availableFrom" value={p.availableFrom} />
      )}
      {stage === "STUDENT" ? (
        // Students search by course only.
        <input type="hidden" name="jobKeywords" value="" />
      ) : (
        <Field
          label={stage === "EXPERIENCED" ? "Job titles to search for" : "Job keywords (optional)"}
          htmlFor="jobKeywords"
          error={e.jobKeywords}
          hint={
            stage === "EXPERIENCED"
              ? "Required. One per line, up to 5, like the titles you'd apply for."
              : "Add roles you want besides your course, one per line. Leave empty to search by course only."
          }
        >
          <Textarea
            id="jobKeywords"
            name="jobKeywords"
            required={stage === "EXPERIENCED"}
            defaultValue={p.jobKeywords}
            placeholder={stage === "EXPERIENCED" ? p.suggested || "Backend Developer\nNode.js Developer" : "React Developer\nData Analyst"}
            className="min-h-20"
          />
        </Field>
      )}
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Search on</legend>
        <div className="flex flex-wrap gap-2">
          {SOURCE_KEYS.map((key) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-slate-200 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-300"
            >
              <input type="checkbox" name="jobSources" value={key} defaultChecked={p.jobSources.includes(key)} className="size-4 rounded" />
              {SOURCES[key].label}
              {key === "INDEED" ? <span className="text-xs text-slate-400">India</span> : null}
            </label>
          ))}
        </div>
        {e.jobSources ? <p className="mt-1 text-xs text-red-600">{e.jobSources}</p> : null}
      </fieldset>
      <div className={narrow ? "grid gap-4" : "grid gap-4 sm:grid-cols-3"}>
        <Field label="Location (optional)" htmlFor="jobLocation">
          <Input id="jobLocation" name="jobLocation" defaultValue={p.jobLocation} placeholder="Bengaluru, Remote…" />
        </Field>
        <Field label="Posted in" htmlFor="postedLimit">
          <Select id="postedLimit" name="postedLimit" defaultValue={p.postedLimit}>
            {POSTED_LIMITS.map((v) => (
              <option key={v} value={v}>
                {POSTED_LABELS[v]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Results per keyword, per site" htmlFor="postsPerQuery" error={e.postsPerQuery}>
          <Input id="postsPerQuery" name="postsPerQuery" type="number" min={5} max={50} defaultValue={p.postsPerQuery} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="autoSearch" defaultChecked={p.autoSearch} className="size-4 rounded" /> Search automatically every few hours
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="jobsOnly" defaultChecked={p.jobsOnly} className="size-4 rounded" /> LinkedIn: only posts with a job attached
        </label>
      </div>
      <p className="text-xs text-slate-500">
        With these settings a search uses up to <strong>{p.costEstimate}</strong> of credit (you have {p.credits}). Fewer sites, keywords or
        results make it cheaper; Naukri costs the most.
      </p>
      <div className="space-y-3">
        <SubmitButton variant="gradient" pendingText="Saving…">
          Save & search now
        </SubmitButton>
        {state?.saved ? (
          state.search && !state.search.started ? (
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
              <strong>Saved, but no search started.</strong> {state.search.reason}
            </p>
          ) : (
            <p className="text-sm text-emerald-700">Saved. Searching now: new jobs appear on the Jobs page in a minute or two.</p>
          )
        ) : null}
      </div>
    </form>
  );
}
