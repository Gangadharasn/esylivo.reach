import Link from "next/link";

import { brand } from "@/components/home/content";
import { LogoMark } from "@/components/logo";

/** The app's logo: the magnifier-and-check tile plus "Esylivo JobHunt" (JobHunt in orange). */
export function Logo({
  tone = "light",
  size = "md",
}: {
  tone?: "light" | "dark";
  size?: "md" | "lg";
}) {
  const color = tone === "light" ? "text-jh-surface" : "text-jh-ink";
  const big = size === "lg";
  const [first, ...rest] = brand.name.split(" ");
  return (
    <Link
      href="/"
      aria-label={`${brand.name} home`}
      className={`inline-flex items-center leading-none font-semibold tracking-[-0.05em] whitespace-nowrap ${color} ${
        big ? "gap-4 text-[44px] tab:text-[56px]" : "gap-2.5 text-[24px]"
      }`}
    >
      <LogoMark size={big ? 56 : 32} className={tone === "light" ? "rounded-[11px] ring-1 ring-white/15" : undefined} />
      <span>
        {first} <span className="text-jh-accent">{rest.join(" ")}</span>
      </span>
    </Link>
  );
}

/** Upright oval, used as a small decorative mark in cards and the marquee. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 26" aria-hidden className={className}>
      <ellipse cx="9" cy="13" rx="8" ry="12" className="fill-jh-accent" />
    </svg>
  );
}
