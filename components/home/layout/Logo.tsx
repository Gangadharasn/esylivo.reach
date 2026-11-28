import Link from "next/link";

import { brand } from "@/components/home/content";

/** Text-only wordmark: just the brand name, no icon. */
export function Logo({
  tone = "light",
  size = "md",
}: {
  tone?: "light" | "dark";
  size?: "md" | "lg";
}) {
  const color = tone === "light" ? "text-jh-surface" : "text-jh-ink";
  const big = size === "lg";
  return (
    <Link
      href="/"
      aria-label={`${brand.name} home`}
      className={`inline-block leading-none font-semibold tracking-[-0.05em] whitespace-nowrap ${color} ${
        big ? "text-[44px] tab:text-[56px]" : "text-[24px]"
      }`}
    >
      {brand.name}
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
