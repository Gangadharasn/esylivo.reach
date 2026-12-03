"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

// Soft gradient tiles for companies without a logo, picked by name so each company keeps its colour.
const TILES = [
  "from-violet-500 to-fuchsia-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-cyan-500 to-blue-500",
  "from-lime-500 to-emerald-500",
  "from-indigo-500 to-purple-500",
];

function tileFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TILES[h % TILES.length];
}

const initials = (name: string) =>
  name
    .replace(/\b(pvt|private|ltd|limited|inc|llp|technologies|solutions|services)\b\.?/gi, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/**
 * Company logo: the listing's own logo, else the icon of the company's website (from the
 * recruiter's work email, or found by company name), else a coloured initials tile. Broken images fall through to the next.
 */
export function CompanyLogo({
  name,
  src,
  domain,
  lookup = true,
  size = 48,
  className,
}: {
  name: string;
  src?: string;
  domain?: string;
  /** Find the logo by company name when nothing else gives one (off for a person's name). */
  lookup?: boolean;
  size?: number;
  className?: string;
}) {
  const sources = [
    src,
    domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128` : "",
    // Looks the company up by name (app/api/logo) when the listing gives no logo or website.
    lookup && name && name !== "Company" ? `/api/logo?v=3&name=${encodeURIComponent(name)}` : "",
  ].filter(Boolean) as string[];
  const [index, setIndex] = useState(0);
  const current = sources[index];
  const imgRef = useRef<HTMLImageElement>(null);
  // An image that failed before the page became interactive never fired onError: check once mounted.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth === 0) setIndex((i) => i + 1);
  }, [index]);

  return (
    <span
      className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/80", className)}
      style={{ width: size, height: size }}
    >
      {current ? (
        // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
        <img
          ref={imgRef}
          src={current}
          alt=""
          width={size}
          height={size}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          className="size-full object-contain p-1.5"
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        <span className={cn("flex size-full items-center justify-center bg-gradient-to-br font-bold text-white", tileFor(name))} style={{ fontSize: size * 0.36 }}>
          {initials(name)}
        </span>
      )}
    </span>
  );
}
