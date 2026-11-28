import { Accordion } from "@/components/home/ui/Accordion";
import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { WordReveal } from "@/components/home/ui/WordReveal";
import { faq } from "@/components/home/content";

export function Faq() {
  return (
    <section
      id="faq"
      className="tab:px-20 desk:px-[120px] flex scroll-mt-20 justify-center px-5 py-16"
    >
      <div className="desk:flex-row desk:gap-[102px] flex w-full max-w-[1000px] flex-col gap-[72px]">
        <div className="desk:max-w-[360px] flex w-full flex-col gap-[45px]">
          <WordReveal lines={[faq.headline]} className="t-h2 text-jh-ink" />
          <Reveal delay={0.2} className="flex flex-col items-start gap-4">
            <p className="t-body-lg text-jh-subtle">{faq.body}</p>
            <Button
              href={faq.cta.href}
              variant="outline-light"
              arrow
              className="w-40"
            >
              {faq.cta.label}
            </Button>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="flex-1">
          <Accordion items={faq.items} />
        </Reveal>
      </div>
    </section>
  );
}
