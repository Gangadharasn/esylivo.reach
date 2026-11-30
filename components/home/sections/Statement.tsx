import { GraduationCap, ScanText } from "lucide-react";

import { statement } from "@/components/home/content";
import { Reveal, ScaleIn } from "@/components/home/ui/Reveal";
import { WordReveal } from "@/components/home/ui/WordReveal";

/**
 * Tall backdrop that fades into the page, with a headline and a short
 * statement about interview prep at the bottom (the reference design's
 * testimonial layout, used here without a quote).
 */
export function Statement() {
  return (
    <section className="section-x relative flex h-[1021px] flex-col items-start justify-end overflow-hidden pt-[120px] pb-16 tab:items-center tab:pb-[120px]">
      <ScaleIn
        from={1.15}
        className="absolute top-0 left-1/2 h-full w-full max-w-[1200px] -translate-x-1/2 [mask-image:linear-gradient(#000_50%,transparent_100%)]"
      >
        <div
          aria-hidden
          className="relative h-full w-full overflow-hidden"
          style={{
            background:
              "radial-gradient(45% 40% at 50% 34%, #ffd2c2 0%, #ffb59b 35%, transparent 70%), linear-gradient(180deg, #ebecef 0%, #dde0e4 100%)",
          }}
        >
          <div className="absolute top-[14%] left-[22%] flex w-[26%] -rotate-6 flex-col gap-3 rounded-[24px] bg-white p-6 shadow-[-8px_8px_0_0_rgb(0_0_0/0.08)]">
            <ScanText className="size-8 text-jh-accent" />
            <span className="h-3 w-3/4 rounded-full bg-jh-line" />
            <span className="h-3 w-full rounded-full bg-jh-line-soft" />
            <span className="h-3 w-2/3 rounded-full bg-jh-line-soft" />
            <span className="t-h2 text-jh-ink">86</span>
          </div>
          <div className="absolute top-[24%] right-[20%] flex w-[26%] rotate-6 flex-col gap-3 rounded-[24px] bg-jh-night-raised p-6 shadow-[-8px_8px_0_0_rgb(0_0_0/0.2)]">
            <GraduationCap className="size-8 text-jh-accent" />
            <span className="h-3 w-full rounded-full bg-white/15" />
            <span className="h-3 w-5/6 rounded-full bg-white/10" />
            <span className="h-3 w-1/2 rounded-full bg-white/10" />
          </div>
        </div>
      </ScaleIn>

      <div className="relative flex w-full max-w-[1000px] flex-col items-start justify-between gap-10 desk:flex-row desk:items-end">
        <WordReveal lines={[statement.headline]} className="t-h2 w-full text-jh-ink tab:w-[384px]" />
        <Reveal delay={0.2} className="flex w-full flex-1 flex-col gap-6 desk:max-w-[500px]">
          <p className="t-small text-jh-accent">{statement.label}</p>
          <p className="t-body-lg text-jh-ink">{statement.body}</p>
        </Reveal>
      </div>
    </section>
  );
}
