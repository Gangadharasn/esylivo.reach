import { cn } from "@/lib/utils";

/**
 * Esylivo JobHunt mark: a magnifier with a check inside — the search that lands a job.
 * One flat black tile (orange check) so it stays crisp from the browser tab up. Below 24px the check is
 * dropped and the strokes thicken, because fine detail turns to mush at that size.
 */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  const small = size < 24;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect width="40" height="40" rx="11" fill="#0a0a0a" />
      <circle cx="18" cy="18" r="8" stroke={small ? "#fc7819" : "#fff"} strokeWidth={small ? 3.6 : 3.2} />
      <path d="M24 24l6 6" stroke={small ? "#fc7819" : "#fff"} strokeWidth={small ? 4 : 3.6} strokeLinecap="round" />
      {small ? null : <path d="M14.4 18.2l2.6 2.6 4.6-5" stroke="#fc7819" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function Logo({ light, size = 32, className }: { light?: boolean; size?: number; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cn("text-[1.1rem] font-bold leading-none tracking-[-0.02em]", light ? "text-white" : "text-slate-900")}>
        Esylivo
        <span className={cn("ml-1 font-medium", light ? "text-brand-400" : "text-brand-500")}>JobHunt</span>
      </span>
    </span>
  );
}
