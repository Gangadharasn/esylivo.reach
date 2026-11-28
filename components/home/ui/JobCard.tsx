import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Tag } from "./Tag";
import { BrandMark } from "@/components/home/layout/Logo";
import type { Job } from "@/components/home/content";

/**
 * Dark job card: title block, tag block, a patterned footer strip and a round
 * arrow badge hanging off the top-right corner. Hover grows a soft circle
 * behind the details.
 */
export function JobCard({ job, href }: { job: Job; href: string }) {
  return (
    <Link
      href={href}
      className="group rounded-jh-card border-jh-night-raised bg-jh-night-raised relative flex w-[307px] flex-col border shadow-[-8px_8px_0_0_rgb(0_0_0/0.35)]"
    >
      <span className="relative flex flex-col gap-2 overflow-hidden rounded-t-[24px] p-2">
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 size-[34px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] transition-all duration-500 ease-out group-hover:size-[544px] motion-reduce:transition-none"
        />
        <span className="relative flex flex-col gap-4 rounded-2xl bg-white/[0.04] p-4">
          <BrandMark className="h-[21px] w-[15px] [&_ellipse]:fill-[#616a75]" />
          <span className="flex flex-col gap-4">
            <span className="t-card-title text-jh-line block">{job.title}</span>
            <span className="t-small text-jh-subtle">{job.company} · {job.location}</span>
          </span>
        </span>
        <span className="relative flex min-h-[66px] flex-wrap gap-2 rounded-2xl bg-white/[0.04] p-4">
          {job.tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </span>
      </span>
      {/* Footer strip: a field of small dots. */}
      <span
        aria-hidden
        className="block h-28 rounded-b-[24px]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgb(97 106 117 / 0.55) 1.5px, transparent 1.6px)",
          backgroundSize: "14px 14px",
          backgroundPosition: "center",
        }}
      />
      <span
        aria-hidden
        className="absolute -top-[43px] -right-[39px] z-10 grid size-[87px] place-items-center rounded-full bg-[#0e0f0f] transition-transform group-hover:rotate-[-45deg]"
      >
        <ArrowRight className="size-10 text-[#fafafa]" strokeWidth={2.5} />
      </span>
    </Link>
  );
}
