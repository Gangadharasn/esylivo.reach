import { features } from "@/components/home/content";
import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { WordReveal } from "@/components/home/ui/WordReveal";

/** Feature grid in the reference design's resource-card style: tinted thumbnail, title, summary. */
export function Features() {
  return (
    <section id="features" className="flex scroll-mt-20 flex-col items-center gap-16 p-4 tab:p-[120px]">
      <div className="flex w-full flex-col items-center gap-4 text-center">
        <WordReveal lines={[features.headline]} className="t-h2 w-full max-w-[600px] text-jh-ink" />
        <Reveal delay={0.2}>
          <Button href={features.cta.href} variant="outline-light" className="w-40">
            {features.cta.label}
          </Button>
        </Reveal>
      </div>

      <Reveal className="grid w-full max-w-[1000px] gap-5 tab:grid-cols-3">
        {features.items.map(({ icon: Icon, title, body, hue }) => (
          <div key={title} className="group flex flex-col gap-4">
            <div
              className="grid aspect-[1.3599] w-full place-items-center overflow-hidden rounded-lg"
              style={{
                background: `radial-gradient(120% 90% at 20% 10%, hsl(${hue} 45% 82%), hsl(${hue} 22% 42%))`,
              }}
            >
              <span className="grid size-14 place-items-center rounded-full bg-jh-snow transition-transform duration-300 group-hover:scale-110">
                <Icon aria-hidden className="size-6 text-jh-accent" />
              </span>
            </div>
            <div className="flex min-h-20 flex-col gap-2">
              <h3 className="t-body text-jh-ink">{title}</h3>
              <p className="t-small text-jh-subtle">{body}</p>
            </div>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
