import { Check } from "lucide-react";

import { pricing } from "@/components/home/content";
import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { WordReveal } from "@/components/home/ui/WordReveal";

/** Two plan cards: a white one and a dark featured one, in the bento card style. */
export function Pricing() {
  return (
    <section id="pricing" className="flex scroll-mt-20 flex-col items-center gap-16 bg-jh-page p-4 py-[120px] tab:px-[120px]">
      <div className="flex w-full max-w-[600px] flex-col items-center gap-4 text-center">
        <WordReveal lines={[pricing.headline]} className="t-h2 w-full text-jh-ink" />
        <Reveal delay={0.2}>
          <p className="t-body-lg text-jh-muted">{pricing.body}</p>
        </Reveal>
      </div>

      <Reveal className="grid w-full max-w-[1000px] gap-4 tab:grid-cols-2">
        {pricing.plans.map((plan) => {
          const dark = plan.featured;
          return (
            <div
              key={plan.name}
              className={`relative flex flex-col gap-8 rounded-jh-card p-8 tab:p-10 ${
                dark ? "bg-jh-night-raised text-jh-surface" : "border border-jh-line bg-jh-surface text-jh-ink"
              }`}
            >
              {plan.badge && (
                <span className="t-small absolute top-8 right-8 rounded-[80px] bg-jh-accent px-4 py-1 font-bold text-white shadow-[0_0_0_6px_var(--jh-accent-soft)]">
                  {plan.badge}
                </span>
              )}
              <div className="flex flex-col gap-2">
                <p className="t-body-lg">{plan.name}</p>
                <p className="t-h2">
                  {plan.price}
                  <span className={`t-body ${dark ? "text-jh-faint" : "text-jh-subtle"}`}>{plan.period}</span>
                </p>
                <p className={`t-small ${dark ? "text-jh-faint" : "text-jh-subtle"}`}>{plan.note}</p>
              </div>
              <ul className="flex flex-1 flex-col gap-3">
                {plan.items.map((item) => (
                  <li key={item} className={`t-small flex items-center gap-3 ${dark ? "text-jh-line" : "text-jh-muted"}`}>
                    <Check aria-hidden className="size-4 shrink-0 text-jh-accent" strokeWidth={3} />
                    {item}
                  </li>
                ))}
              </ul>
              <Button href={plan.cta.href} variant={dark ? "light" : "primary"} className="w-full">
                {plan.cta.label}
              </Button>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
