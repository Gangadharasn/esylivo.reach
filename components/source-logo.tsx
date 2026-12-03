import { cn } from "@/lib/utils";

// Small brand-coloured marks showing where a job was found. Simple lettermarks in each
// site's colour (not their trademarked artwork), with the site name for screen readers.
const MARKS: Record<string, { bg: string; glyph: string; label: string }> = {
  LINKEDIN: { bg: "#0A66C2", glyph: "in", label: "LinkedIn" },
  NAUKRI: { bg: "#275DF5", glyph: "N", label: "Naukri" },
  INDEED: { bg: "#2557A7", glyph: "i", label: "Indeed" },
  FOUNDIT: { bg: "#6E2ADB", glyph: "f", label: "Foundit" },
  INTERNSHALA: { bg: "#008BDC", glyph: "IS", label: "Internshala" },
};

export function SourceLogo({ source, size = 18, withLabel = false, className }: { source: string; size?: number; withLabel?: boolean; className?: string }) {
  const m = MARKS[source] ?? { bg: "#64748B", glyph: source.slice(0, 1), label: source };
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} title={`Found on ${m.label}`}>
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-[5px] font-bold leading-none text-white"
        style={{ width: size, height: size, background: m.bg, fontSize: size * (m.glyph.length > 1 ? 0.5 : 0.62), fontFamily: "Arial, sans-serif" }}
        aria-hidden="true"
      >
        {m.glyph}
      </span>
      {withLabel ? <span className="text-xs font-medium text-slate-500">{m.label}</span> : <span className="sr-only">{m.label}</span>}
    </span>
  );
}
