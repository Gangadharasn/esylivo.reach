import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { StarBadge } from "@/components/home/ui/StarBadge";
import { WordReveal } from "@/components/home/ui/WordReveal";
import { infoA, infoB } from "@/components/home/content";

export function InfoBlocks() {
  return (
    <>
      <section id="how" className="section-x scroll-mt-20 py-[120px]">
        <div className="tab:flex-col desk:flex-row mx-auto flex max-w-[1000px] flex-col items-start gap-16">
          <WordReveal
            lines={[infoA.headline]}
            className="t-display text-jh-ink desk:flex-1 w-full"
          />
          <Reveal className="desk:max-w-[300px] flex w-full flex-col items-start gap-[45px]">
            <p className="t-body-lg text-jh-muted">{infoA.body}</p>
            <Button
              href={infoA.cta.href}
              variant="outline-light"
              arrow
              className="w-40"
            >
              {infoA.cta.label}
            </Button>
          </Reveal>
        </div>
      </section>

      <section className="section-x py-[120px]">
        <div className="desk:flex-row mx-auto flex max-w-[1000px] flex-col-reverse items-start justify-between gap-16">
          <Reveal className="desk:w-[300px] desk:self-stretch flex w-full flex-col justify-between gap-16">
            <div className="flex max-w-[300px] flex-col items-start gap-[45px]">
              <p className="t-body text-jh-muted">{infoB.body}</p>
              <Button
                href={infoB.cta.href}
                variant="outline-light"
                arrow
                className="w-40"
              >
                {infoB.cta.label}
              </Button>
            </div>
            <StarBadge className="size-[170px]" />
          </Reveal>
          <WordReveal
            lines={[infoB.headline]}
            className="t-display text-jh-ink desk:max-w-[500px] w-full"
          />
        </div>
      </section>
    </>
  );
}
