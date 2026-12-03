"use client";

import { ArrowLeft, ArrowRight, Award, Briefcase, CheckCircle2, FileText, FolderGit2, GraduationCap, IndianRupee, Loader2, Plus, Save, Sparkles, Trash2, UserRound, Wrench, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import type { Education, Experience, Profile, Project } from "@/lib/profile";
import { canonicalSkill } from "@/lib/skills";
import { cn } from "@/lib/utils";
import type { ProfileInput } from "@/lib/validators";

import { saveProfileAction } from "./actions";

const blankExperience: Experience = { role: "", company: "", start: "", end: "", bullets: [""] };
const blankEducation: Education = { degree: "", school: "", year: "", score: "" };
const blankProject: Project = { name: "", description: "", tech: "" };

export function ProfileEditor({ initial }: { initial: Profile }) {
  const [p, setP] = useState<ProfileInput>({
    name: initial.name,
    headline: initial.headline,
    phone: initial.phone,
    location: initial.location,
    linkedin: initial.linkedin,
    website: initial.website,
    summary: initial.summary,
    yearsExperience: initial.yearsExperience,
    skills: initial.skills,
    certifications: initial.certifications,
    currentCtc: initial.currentCtc ?? "",
    expectedCtc: initial.expectedCtc ?? "",
    noticePeriod: initial.noticePeriod ?? "",
    experience: initial.experience.length ? initial.experience : [blankExperience],
    education: initial.education.length ? initial.education : [blankEducation],
    projects: initial.projects,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const set = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) => {
    setP((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };
  const setItem = <K extends "experience" | "education" | "projects">(key: K, i: number, patch: Partial<ProfileInput[K][number]>) =>
    set(key, p[key].map((item, j) => (j === i ? { ...item, ...patch } : item)) as ProfileInput[K]);
  const removeItem = (key: "experience" | "education" | "projects", i: number) =>
    set(key, p[key].filter((_, j) => j !== i) as never);

  // One section at a time. Opens the section named in the URL hash (e.g. /profile#skills) if any.
  const [step, setStep] = useState(0);
  const sections = sectionsFor(initial.careerStage);
  const early = initial.careerStage === "STUDENT" || initial.careerStage === "FRESHER";
  useEffect(() => {
    const i = sections.findIndex((s) => s.id === window.location.hash.slice(1));
    if (i > 0) setStep(i);
  }, []);
  const show = (id: SectionId) => sections[step].id === id;
  const last = step === sections.length - 1;
  const done = sectionDone(p);
  const goTo = (i: number) => {
    setStep(i);
    window.history.replaceState(null, "", `#${sections[i].id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Saves the whole profile; on success optionally moves on to the next section.
  const save = (next: boolean) =>
    start(async () => {
      const result = await saveProfileAction(p);
      if ("errors" in result && result.errors) {
        setErrors(result.errors);
        if (result.errors.name) goTo(0);
      } else {
        setErrors({});
        setSaved(true);
        router.refresh(); // updates the header's profile strength
        if (next && !last) goTo(step + 1);
      }
    });

  const saveBar = (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-card sm:gap-3">
      {step > 0 ? (
        <Button variant="secondary" onClick={() => goTo(step - 1)} disabled={pending}>
          <ArrowLeft className="size-4" /> Back
        </Button>
      ) : null}
      {last ? (
        <Button variant="gradient" onClick={() => save(false)} disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save profile
        </Button>
      ) : (
        <>
          <Button variant="gradient" onClick={() => save(true)} disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} Save & continue <ArrowRight className="size-4" />
          </Button>
          <Button variant="ghost" onClick={() => goTo(step + 1)} disabled={pending}>
            Skip
          </Button>
        </>
      )}
      <span className="ml-auto flex items-center gap-3 text-sm">
        {saved ? <span className="text-emerald-700">Saved</span> : null}
        {Object.keys(errors).length ? <span className="text-red-600">Please fix: {Object.values(errors)[0]}</span> : null}
        <span className="text-slate-400">
          Step {step + 1} of {sections.length}
        </span>
      </span>
      {last ? (
        <Link href="/resume" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 sm:w-auto">
          <FileText className="size-4 text-brand-600" /> See my resume
        </Link>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
      <SectionNav sections={sections} step={step} done={done} onSelect={goTo} />
      <div className="min-w-0 space-y-4">
      {show("about") ? (
      <Card id="about">
        <CardHeader title="About you" description="Shown at the top of every resume." action={<UserRound className="size-5 text-brand-500" />} />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" error={errors.name}>
            <Input id="name" value={p.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field
            label="Headline"
            htmlFor="headline"
            hint={initial.careerStage === "STUDENT" ? "Your course or target role, like “Computer Science student”" : "Your role, like “Full Stack Developer”"}
          >
            <Input
              id="headline"
              value={p.headline}
              onChange={(e) => set("headline", e.target.value)}
              placeholder={initial.careerStage === "STUDENT" ? "Computer Science student" : initial.careerStage === "FRESHER" ? "Frontend Developer (Fresher)" : "Full Stack Developer"}
            />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" value={p.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Location" htmlFor="location">
            <Input id="location" value={p.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru, India" />
          </Field>
          <Field label="LinkedIn URL" htmlFor="linkedin">
            <Input id="linkedin" value={p.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="https://linkedin.com/in/you" />
          </Field>
          <Field label="Portfolio / GitHub (optional)" htmlFor="website">
            <Input id="website" value={p.website} onChange={(e) => set("website", e.target.value)} placeholder="https://github.com/you" />
          </Field>
          <Field label="Years of experience" htmlFor="years" hint={early ? "Internships and part-time work count. 0 is fine." : undefined}>
            <Input id="years" type="number" min={0} max={60} value={p.yearsExperience} onChange={(e) => set("yearsExperience", Number(e.target.value) || 0)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Summary" htmlFor="summary" hint="2–3 sentences about what you do best. Each resume adds a line aimed at the job.">
              <AutoTextarea id="summary" value={p.summary} onChange={(e) => set("summary", e.target.value)} />
            </Field>
          </div>
        </div>
      </Card>
      ) : null}

      {show("recruiters") ? (
      <Card id="recruiters">
        <CardHeader
          title="For recruiters"
          description="Listed point by point in your application emails when filled in. Leave empty to keep them private."
          action={<IndianRupee className="size-5 text-brand-500" />}
        />
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <Field label="Current CTC" htmlFor="currentCtc">
            <Input id="currentCtc" value={p.currentCtc} onChange={(e) => set("currentCtc", e.target.value)} placeholder="e.g. 12 LPA" />
          </Field>
          <Field label="Expected CTC" htmlFor="expectedCtc">
            <Input id="expectedCtc" value={p.expectedCtc} onChange={(e) => set("expectedCtc", e.target.value)} placeholder="e.g. 18 LPA" />
          </Field>
          <Field label="Notice period" htmlFor="noticePeriod">
            <Input id="noticePeriod" value={p.noticePeriod} onChange={(e) => set("noticePeriod", e.target.value)} placeholder="e.g. 30 days / Immediate" />
          </Field>
        </div>
      </Card>
      ) : null}

      {show("skills") ? (
      <Card id="skills">
        <CardHeader
          title="Skills"
          description="Used to score each job and to order your resume. Add the exact tools you know."
          action={<Wrench className="size-5 text-brand-500" />}
        />
        <div className="p-5">
          <TagInput values={p.skills} onChange={(v) => set("skills", v)} placeholder="Type a skill and press Enter, e.g. React" />
        </div>
      </Card>
      ) : null}

      {show("experience") ? (
      <Card id="experience">
        <CardHeader
          title={sections[step].label}
          description={
            early
              ? "Optional. Internships, freelance or part-time work, newest first. Each line of the description becomes a bullet point."
              : "Newest first. Each line of the description becomes a bullet point."
          }
          action={<AddButton label={early ? "Add internship" : "Add experience"} onClick={() => set("experience", [blankExperience, ...p.experience])} />}
        />
        <div className="space-y-4 p-5">
          {p.experience.map((e, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <EntryHeader label={e.role || e.company || "New experience"} onRemove={() => removeItem("experience", i)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={e.role} onChange={(ev) => setItem("experience", i, { role: ev.target.value })} placeholder="Role, e.g. Software Engineer" aria-label="Role" />
                <Input value={e.company} onChange={(ev) => setItem("experience", i, { company: ev.target.value })} placeholder="Company" aria-label="Company" />
                <Input value={e.start} onChange={(ev) => setItem("experience", i, { start: ev.target.value })} placeholder="Start, e.g. Jan 2022" aria-label="Start" />
                <Input value={e.end} onChange={(ev) => setItem("experience", i, { end: ev.target.value })} placeholder="End, e.g. Present" aria-label="End" />
              </div>
              <AutoTextarea
                className="mt-3"
                value={e.bullets.join("\n")}
                onChange={(ev) => setItem("experience", i, { bullets: ev.target.value.split("\n") })}
                placeholder={"One achievement per line\nBuilt a React dashboard used by 5,000 users\nCut API response time by 40% with Redis caching"}
                aria-label="Achievements"
              />
            </div>
          ))}
        </div>
      </Card>
      ) : null}

      {show("education") ? (
      <Card id="education">
        <CardHeader
          title="Education"
          description="Most recent first."
          action={<AddButton label="Add education" onClick={() => set("education", [blankEducation, ...p.education])} />}
        />
        <div className="space-y-4 p-5">
          {p.education.map((e, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <EntryHeader label={e.degree || e.school || "New education"} onRemove={() => removeItem("education", i)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={e.degree} onChange={(ev) => setItem("education", i, { degree: ev.target.value })} placeholder="Degree, e.g. B.E. Computer Science" aria-label="Degree" />
                <Input value={e.school} onChange={(ev) => setItem("education", i, { school: ev.target.value })} placeholder="College / University" aria-label="College" />
                <Input value={e.year} onChange={(ev) => setItem("education", i, { year: ev.target.value })} placeholder="Year, e.g. 2018 – 2022" aria-label="Year" />
                <Input value={e.score} onChange={(ev) => setItem("education", i, { score: ev.target.value })} placeholder="CGPA / % (optional)" aria-label="Score" />
              </div>
            </div>
          ))}
        </div>
      </Card>
      ) : null}

      {show("projects") ? (
      <Card id="projects">
        <CardHeader
          title="Projects"
          description="Optional, great for freshers. Newest first."
          action={<AddButton label="Add project" onClick={() => set("projects", [blankProject, ...p.projects])} />}
        />
        <div className="space-y-4 p-5">
          {p.projects.map((pr, i) => (
            <div key={i} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <EntryHeader label={pr.name || "New project"} onRemove={() => removeItem("projects", i)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={pr.name} onChange={(ev) => setItem("projects", i, { name: ev.target.value })} placeholder="Project name" aria-label="Project name" />
                <Input value={pr.tech} onChange={(ev) => setItem("projects", i, { tech: ev.target.value })} placeholder="Tech used, e.g. Next.js, MongoDB" aria-label="Tech" />
              </div>
              <AutoTextarea className="mt-3" value={pr.description} onChange={(ev) => setItem("projects", i, { description: ev.target.value })} placeholder="What it does and your part in it" aria-label="Description" />
            </div>
          ))}
          {!p.projects.length ? <p className="py-6 text-center text-sm text-slate-500">No projects yet. Use Add project to add one.</p> : null}
        </div>
      </Card>
      ) : null}

      {show("certifications") ? (
      <Card id="certifications">
        <CardHeader title="Certifications" description="Optional, one per line." action={<Award className="size-5 text-brand-500" />} />
        <div className="p-5">
          <AutoTextarea value={p.certifications.join("\n")} onChange={(e) => set("certifications", e.target.value.split("\n"))} placeholder="AWS Certified Cloud Practitioner" />
        </div>
      </Card>
      ) : null}

      {saveBar}
      </div>
    </div>
  );
}

const ALL_SECTIONS = [
  { id: "about", label: "About you", icon: UserRound },
  { id: "recruiters", label: "For recruiters", icon: IndianRupee },
  { id: "skills", label: "Skills", icon: Wrench },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "certifications", label: "Certifications", icon: Award },
] as const;

type SectionId = (typeof ALL_SECTIONS)[number]["id"];
type Section = { id: SectionId; label: string; icon: (typeof ALL_SECTIONS)[number]["icon"] };

/**
 * The steps for this user. Students and freshers have no CTC or notice period, so no
 * "For recruiters" step; their education and projects come first, and work history is
 * called internships. Experienced users get every step, in the original order.
 */
function sectionsFor(stage: string | undefined): Section[] {
  const by = (id: SectionId, label?: string): Section => {
    const s = ALL_SECTIONS.find((x) => x.id === id)!;
    return { ...s, label: label ?? s.label };
  };
  if (stage === "STUDENT" || stage === "FRESHER") {
    return [by("about"), by("education"), by("skills"), by("projects"), by("experience", stage === "STUDENT" ? "Internships" : "Internships & experience"), by("certifications")];
  }
  return ALL_SECTIONS.map((x) => by(x.id));
}

/** Whether each section has enough in it to count as filled in (drives the checkmarks). */
function sectionDone(p: ProfileInput): Record<SectionId, boolean> {
  return {
    about: Boolean(p.name && p.headline && p.phone),
    recruiters: Boolean(p.expectedCtc || p.noticePeriod),
    skills: p.skills.length >= 3,
    experience: p.experience.some((e) => e.role || e.company),
    education: p.education.some((e) => e.degree || e.school),
    projects: p.projects.some((pr) => pr.name),
    certifications: p.certifications.some(Boolean),
  };
}

/** The list of sections. Click one to open it; a check shows which are filled in. */
function SectionNav({ sections, step, done, onSelect }: { sections: Section[]; step: number; done: Record<SectionId, boolean>; onSelect: (i: number) => void }) {
  const item = (i: number, compact: boolean) => {
    const { id, label, icon: Icon } = sections[i];
    const on = i === step;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelect(i)}
        aria-current={on ? "step" : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-xl text-sm font-medium transition-colors",
          compact ? "shrink-0 px-3.5 py-2 ring-1" : "w-full px-3 py-2.5 text-left",
          on
            ? compact
              ? "bg-ink text-white ring-ink"
              : "bg-white text-slate-900 shadow-card ring-1 ring-slate-200"
            : compact
              ? "bg-white text-slate-600 ring-slate-200"
              : "text-slate-600 hover:bg-white hover:text-slate-900",
        )}
      >
        <Icon className={cn("size-4", on && compact ? "text-brand-400" : "text-brand-500")} />
        <span className="flex-1">{label}</span>
        {done[id] ? <CheckCircle2 className={cn("size-4", on && compact ? "text-emerald-300" : "text-emerald-500")} aria-label="Filled in" /> : null}
      </button>
    );
  };

  return (
    <>
      {/* Phones and tablets: a row of pills you can swipe. */}
      <nav aria-label="Profile sections" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden">
        {sections.map((_, i) => item(i, true))}
      </nav>
      {/* Wide screens: a list beside the form. */}
      <nav aria-label="Profile sections" className="hidden lg:block">
        <div className="sticky top-24 space-y-1">{sections.map((_, i) => item(i, false))}</div>
      </nav>
    </>
  );
}

function TagInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  /**
   * Adds typed skills under their standard name ("node" -> "Node.js", as saving does) and says when
   * one is already in the list, so nothing silently disappears.
   */
  const add = (raw: string) => {
    const typed = raw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    setDraft("");
    if (!typed.length) return;
    const have = new Set(values.map((v) => v.toLowerCase()));
    const added: string[] = [];
    const dupes: string[] = [];
    for (const t of typed) {
      const name = canonicalSkill(t);
      if (have.has(name.toLowerCase())) dupes.push(name);
      else {
        have.add(name.toLowerCase());
        added.push(name);
      }
    }
    if (added.length) onChange([...values, ...added]);
    setNote(dupes.length ? `Already in your skills: ${[...new Set(dupes)].join(", ")}` : "");
  };
  // Keep half-typed text when the box closes (e.g. switching to another section).
  const pending = useRef({ draft, add });
  pending.current = { draft, add };
  useEffect(() => () => pending.current.add(pending.current.draft), []);

  return (
    <div>
    <div className="flex flex-wrap gap-2 rounded-lg border border-slate-300 bg-white p-2 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
      {values.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1.5 text-sm font-medium text-brand-700">
          {v}
          <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="rounded-full p-0.5 hover:bg-brand-100">
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => (/[,\n]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={() => add(draft)}
        placeholder={values.length ? "Add more…" : placeholder}
        className="min-w-48 flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none"
      />
      {!values.length ? (
        <p className="flex w-full items-center gap-1 px-1 text-xs text-slate-500">
          <Sparkles className="size-3 text-brand-500" /> Tip: paste a comma-separated list to add many at once.
        </p>
      ) : null}
    </div>
      <p className="mt-2 text-xs text-slate-500" aria-live="polite">
        {note ? <span className="font-medium text-amber-700">{note}. </span> : null}
        Press Enter or type a comma to add a skill. {values.length}/80.
      </p>
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="secondary" onClick={onClick} className="shrink-0 px-3 py-2">
      <Plus className="size-4" /> {label}
    </Button>
  );
}

/** Top row of an experience/education/project entry: what it is, and Remove in the corner. */
function EntryHeader({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <p className="min-w-0 truncate text-sm font-semibold text-slate-700">{label}</p>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="size-3.5" /> Remove
      </button>
    </div>
  );
}

/** A textarea that grows with its text instead of scrolling. */
function AutoTextarea({ className, value, ...props }: React.ComponentProps<"textarea">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <Textarea ref={ref} value={value} rows={4} className={cn("resize-none overflow-hidden leading-relaxed", className)} {...props} />;
}
