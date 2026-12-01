"use client";

import { Check, Download, ExternalLink, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { RESUME_TEMPLATES, type ResumeTemplate, type ResumeTemplateId } from "@/lib/resume-templates";
import { cn } from "@/lib/utils";

import { saveTemplateAction } from "./actions";

/** Template list on the left, live PDF of the user's own resume in the chosen template on the right. */
export function ResumeStudio({ current }: { current: string }) {
  const [selected, setSelected] = useState(current);
  const [loading, setLoading] = useState(true);
  const [saving, start] = useTransition();
  const active = RESUME_TEMPLATES.find((t) => t.id === selected) ?? RESUME_TEMPLATES[0];
  const pdfUrl = `/api/jobs/general/resume?template=${active.id}`;

  const choose = (id: ResumeTemplateId) => {
    if (id === selected) return;
    setSelected(id);
    setLoading(true);
    start(() => saveTemplateAction(id));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section aria-label="Templates">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold text-slate-900">Choose a template</h2>
          <p className="text-xs text-slate-500">All single-column and ATS-friendly</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {RESUME_TEMPLATES.map((t) => {
            const on = t.id === active.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => choose(t.id)}
                aria-pressed={on}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-2xl bg-white text-left ring-1 transition-all",
                  on ? "shadow-lg shadow-brand-600/10 ring-2 ring-brand-500" : "ring-slate-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-slate-300",
                )}
              >
                <span className="relative block bg-slate-50 p-3">
                  <MiniResume t={t} />
                  {on ? (
                    <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-brand-600 text-white shadow">
                      <Check className="size-3.5" />
                    </span>
                  ) : null}
                </span>
                <span className="block border-t border-slate-100 px-3 py-2.5">
                  <span className="block text-sm font-semibold text-slate-900">{t.name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{t.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Preview" className="lg:sticky lg:top-20 lg:self-start">
        <div className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Preview</p>
              <p className="flex items-center gap-2 truncate font-semibold text-slate-900">
                {active.name}
                {saving ? <Loader2 className="size-3.5 animate-spin text-slate-400" /> : <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Saved</span>}
              </p>
            </div>
            <div className="flex gap-2">
              <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                <ExternalLink className="size-4" /> Open
              </a>
              <a href={pdfUrl} download className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800">
                <Download className="size-4" /> Download
              </a>
            </div>
          </div>
          <div className="relative h-[70vh] min-h-[480px] bg-slate-100 lg:h-[calc(100dvh-12rem)]">
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" /> Building your resume…
              </div>
            ) : null}
            <iframe
              key={active.id}
              src={`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`}
              title={`Your resume in the ${active.name} template`}
              onLoad={() => setLoading(false)}
              className={cn("size-full transition-opacity", loading ? "opacity-0" : "opacity-100")}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

const INK = "#1f2937";

/**
 * A tiny drawing of the template's layout (header, section headings, bullets, skill tags,
 * edge strip and density), driven by the template's own layout fields.
 */
function MiniResume({ t }: { t: ResumeTemplate }) {
  const { accent } = t;
  const tint = `${accent}22`;
  const center = t.header === "centered";
  const compact = t.density === "compact";
  const sections = compact ? ["Summary", "Skills", "Experience", "Projects", "Education"] : ["Summary", "Skills", "Experience"];
  const line = (w: string) => <div className="h-1 rounded-full bg-slate-300" style={{ width: w }} />;
  const contact = <div className={cn("mt-1 h-0.5 w-4/5 rounded-full bg-slate-200", center && "mx-auto")} />;

  const header = (() => {
    switch (t.header) {
      case "band":
        return (
          <>
            <div className="px-2.5 pb-2 pt-2.5" style={{ background: accent }}>
              <div className="h-2 w-2/3 rounded-full bg-white" />
              <div className="mt-1 h-1 w-1/3 rounded-full bg-white/60" />
            </div>
            <div className="px-2.5">{contact}</div>
          </>
        );
      case "split":
        return (
          <div className="px-2.5 pt-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="h-2 w-full rounded-full" style={{ background: INK }} />
                <div className="mt-1 h-1 w-2/3 rounded-full" style={{ background: accent }} />
              </div>
              <div className="flex w-1/3 flex-col items-end gap-0.5 pt-0.5">
                <div className="h-0.5 w-full rounded-full bg-slate-300" />
                <div className="h-0.5 w-3/4 rounded-full bg-slate-300" />
                <div className="h-0.5 w-5/6 rounded-full bg-slate-300" />
              </div>
            </div>
            <div className="mt-1.5 h-0.5 w-full" style={{ background: accent }} />
          </div>
        );
      case "boxed":
        return (
          <div className="px-2 pt-2">
            <div className="rounded-md border px-1.5 py-1.5" style={{ background: tint, borderColor: accent }}>
              <div className="h-2 w-2/3 rounded-full" style={{ background: INK }} />
              <div className="mt-1 h-1 w-1/3 rounded-full" style={{ background: accent }} />
              {contact}
            </div>
          </div>
        );
      default:
        return (
          <>
            {t.header === "stripe" ? <div className="h-1" style={{ background: accent }} /> : null}
            <div className={cn("px-2.5 pt-2.5", center && "flex flex-col items-center")}>
              <div className="h-2 w-2/3 rounded-full" style={{ background: INK }} />
              <div className="mt-1 h-1 w-1/3 rounded-full" style={{ background: accent === "#111827" ? "#94a3b8" : accent }} />
              {contact}
              {center && t.heading === "plain" ? <div className="mt-1 h-px w-1/5" style={{ background: accent }} /> : null}
            </div>
          </>
        );
    }
  })();

  const heading = (() => {
    const label = (w = "w-1/3", color: string = accent) => <div className={cn("h-1 rounded-full", w)} style={{ background: color }} />;
    switch (t.heading) {
      case "double":
        return (
          <div className="mb-1">
            {label()}
            <div className="mt-0.5 h-[2px] w-full" style={{ background: accent }} />
            <div className="mt-px h-px w-full" style={{ background: accent }} />
          </div>
        );
      case "bar":
        return (
          <div className="mb-1 flex items-center gap-1">
            <div className="h-1.5 w-0.5" style={{ background: accent }} />
            {label("w-1/3", INK)}
          </div>
        );
      case "fill":
        return (
          <div className="mb-1 flex h-2 items-center rounded-sm px-1" style={{ background: tint }}>
            {label()}
          </div>
        );
      case "plain":
        return <div className={cn("mb-1 flex", center && "justify-center")}>{label()}</div>;
      default:
        return (
          <div className="mb-1">
            {label()}
            <div className="mt-0.5 h-px w-full bg-slate-200" />
          </div>
        );
    }
  })();

  const glyph =
    t.bullet === "dash" ? "h-px w-1.5" : t.bullet === "square" ? "size-1" : "size-1 rounded-full";
  const bulletLine = (w: string) => (
    <div className="flex items-center gap-0.5">
      <span className={cn("shrink-0", glyph)} style={{ background: accent }} />
      {line(w)}
    </div>
  );

  return (
    <div className="relative mx-auto aspect-[1/1.3] w-full max-w-36 overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-slate-200">
      {t.strip ? <div className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} /> : null}
      <div className={cn(t.strip && "pl-1")}>
        {header}
        <div className={cn("px-2.5", compact ? "space-y-1 py-1.5" : t.density === "airy" ? "space-y-2.5 py-2.5" : "space-y-2 py-2")}>
          {sections.map((s) => (
            <div key={s}>
              {heading}
              {s === "Skills" && t.chips ? (
                <div className="flex flex-wrap gap-0.5">
                  {[8, 10, 7, 9].map((w, i) => (
                    <span key={i} className="h-1.5 rounded-full" style={{ width: w * 2, background: i < 2 ? `${accent}33` : "#e2e8f0" }} />
                  ))}
                </div>
              ) : s === "Experience" ? (
                <div className="space-y-0.5">
                  {bulletLine("90%")}
                  {bulletLine("80%")}
                  {compact ? null : bulletLine("65%")}
                </div>
              ) : (
                <div className="space-y-0.5">
                  {line("100%")}
                  {compact ? null : line("85%")}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
