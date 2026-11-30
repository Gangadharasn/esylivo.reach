"use client";

import { Check, Eye, LayoutTemplate } from "lucide-react";
import { useState, useTransition } from "react";

import { Card, CardHeader } from "@/components/ui";
import { RESUME_TEMPLATES, type ResumeTemplate, type ResumeTemplateId } from "@/lib/resume-templates";
import { cn } from "@/lib/utils";

import { saveTemplateAction } from "./actions";

export function TemplatePicker({ current }: { current: string }) {
  const [selected, setSelected] = useState(current);
  const [, start] = useTransition();

  const choose = (id: ResumeTemplateId) => {
    setSelected(id);
    start(() => saveTemplateAction(id));
  };

  return (
    <Card>
      <CardHeader
        title="Resume template"
        description="Used for every tailored resume. All templates are single-column and ATS-friendly."
        action={<LayoutTemplate className="size-5 text-brand-500" />}
      />
      <div className="grid grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-5 md:grid-cols-3 xl:grid-cols-5">
        {RESUME_TEMPLATES.map((t) => {
          const active = selected === t.id;
          return (
            <div
              key={t.id}
              className={cn(
                "flex flex-col overflow-hidden rounded-xl ring-1 transition-shadow",
                active ? "shadow-lg shadow-brand-600/10 ring-2 ring-brand-500" : "ring-slate-200 hover:shadow-md",
              )}
            >
              <button type="button" onClick={() => choose(t.id)} className="relative block bg-slate-50 p-3 text-left" aria-label={`Use the ${t.name} template`}>
                <MiniResume t={t} />
                {active ? (
                  <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-brand-600 text-white shadow">
                    <Check className="size-3.5" />
                  </span>
                ) : null}
              </button>
              <div className="flex flex-1 flex-col p-3">
                <p className="font-semibold text-slate-900">{t.name}</p>
                <p className="mt-0.5 flex-1 text-xs text-slate-500">{t.description}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => choose(t.id)}
                    className={cn(
                      "flex-1 rounded-lg px-2 py-1.5 text-xs font-medium",
                      active ? "bg-brand-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50",
                    )}
                  >
                    {active ? "Selected" : "Use"}
                  </button>
                  <a
                    href={`/api/jobs/general/resume?template=${t.id}`}
                    target="_blank"
                    className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                    aria-label={`Preview the ${t.name} template`}
                  >
                    <Eye className="size-3.5" /> PDF
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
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
