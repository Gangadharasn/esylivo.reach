import { Button } from "@/components/home/ui/Button";
import { JobCard } from "@/components/home/ui/JobCard";
import { Reveal } from "@/components/home/ui/Reveal";
import { StarBadge } from "@/components/home/ui/StarBadge";
import { WordReveal } from "@/components/home/ui/WordReveal";
import { featured } from "@/components/home/content";

export function FeaturedRoles() {
  return (
    <section className="section-x flex flex-col items-center gap-[104px] pt-[120px]">
      <div className="flex w-full flex-col items-center gap-4 text-center">
        <WordReveal
          lines={[featured.headline]}
          className="t-h2 text-jh-ink w-full max-w-[600px]"
        />
        <Reveal delay={0.2}>
          <Button
            href={featured.cta.href}
            variant="outline-light"
            className="w-[161px]"
          >
            {featured.cta.label}
          </Button>
        </Reveal>
      </div>

      <Reveal className="tab:h-[413px] relative h-[760px] w-full max-w-[960px]">
        <div className="tab:top-px tab:left-[33%] absolute top-0 left-1/2 -translate-x-1/2 -rotate-[4deg]">
          <JobCard job={featured.jobs[0]} href="/register" />
        </div>
        <div className="tab:top-2 tab:left-[62%] absolute top-[340px] left-1/2 -translate-x-1/2 rotate-[4deg]">
          <JobCard job={featured.jobs[1]} href="/register" />
        </div>
        <StarBadge className="absolute -bottom-20 left-1/2 z-10 size-[170px] -translate-x-1/2" />
      </Reveal>
    </section>
  );
}
