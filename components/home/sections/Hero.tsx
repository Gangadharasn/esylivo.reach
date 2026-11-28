import { Check } from "lucide-react";

import { brand, hero } from "@/components/home/content";
import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { StripeField } from "@/components/home/ui/StripeField";
import { WordReveal } from "@/components/home/ui/WordReveal";

/**
 * Full-height hero. It is sticky, so the rest of the page slides up over it.
 * Background: vertical bands tinted with the accent.
 */
export function Hero() {
  return (
    <section className="section-x sticky top-0 z-0 flex h-svh min-h-[640px] items-center justify-center overflow-hidden py-[120px]">
      <StripeField tint="var(--jh-accent)" />

      <div className="pointer-events-none relative flex w-full max-w-[1000px] flex-col items-center gap-4 text-center">
        <Reveal className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 p-2">
          {hero.proof.map((p) => (
            <span key={p} className="t-small flex items-center gap-1.5 whitespace-nowrap text-white">
              <Check aria-hidden className="size-4" strokeWidth={3} />
              {p}
            </span>
          ))}
        </Reveal>

        <div className="flex w-full flex-col items-center gap-6 pb-10 desk:pb-0">
          <WordReveal as="h1" lines={hero.headline} className="t-hero text-jh-surface" delay={0.15} />

          <Reveal delay={0.5} className="flex w-full max-w-[460px] flex-col items-center gap-4">
            <p className="t-lead text-jh-surface">{hero.subhead}</p>
            <Button href={hero.cta.href} variant="light" className="pointer-events-auto h-12 w-[148px] tab:h-14">
              {hero.cta.label}
            </Button>
            <p className="t-xs text-white/75">{brand.demoLogin}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
