"use client";

import { motion } from "motion/react";
import { ArrowRight, Bookmark, Plus, Sparkle } from "lucide-react";
import { Button } from "@/components/home/ui/Button";
import { Reveal } from "@/components/home/ui/Reveal";
import { bento } from "@/components/home/content";

const pop = (delay: number, rotate = 0) => ({
  initial: { opacity: 0, scale: 0.8, rotate },
  whileInView: { opacity: 1, scale: 1, rotate },
  viewport: { once: true },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
});

function CardText({
  eyebrow,
  title,
  cta,
}: {
  eyebrow: string;
  title: string;
  cta: { label: string; href: string };
}) {
  return (
    <div className="relative z-10 flex w-full max-w-[300px] flex-col items-center gap-6 px-4 text-center">
      <p className="t-body-lg text-jh-subtle">{eyebrow}</p>
      <h3 className="t-h3 text-jh-surface">{title}</h3>
      <Button href={cta.href} variant="outline-dark" className="h-12 w-[148px]">
        {cta.label}
      </Button>
    </div>
  );
}

function Dots({ count }: { count: number }) {
  return (
    <span className="flex items-end gap-1">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="size-4 rounded-full bg-[#f9f9f9]" />
      ))}
    </span>
  );
}

/** Concentric arcs with keyword pills scattered over them. 503 x 451 canvas. */
function TalentArt() {
  const [a, b, c, d] = bento.talent.pills;
  const pill =
    "absolute flex items-center gap-6 rounded-[80px] px-9 py-6 t-pill text-[#f9f9f9] whitespace-nowrap";
  const fill = {
    background:
      "linear-gradient(180deg, #ff6a37 0%, #ff480e 60%, #e23c06 100%)",
  };
  return (
    <div className="relative h-[451px] w-[503px] shrink-0" aria-hidden>
      <motion.svg
        {...pop(0)}
        viewBox="0 0 1045 522"
        className="absolute top-0 left-[-272px] h-[522px] w-[1045px]"
        fill="none"
        stroke="var(--jh-accent)"
      >
        {[83, 156, 270, 402, 522].map((r, i) => (
          <path
            key={r}
            d={`M ${522.5 - r} 522 A ${r} ${r} 0 0 1 ${522.5 + r} 522`}
            strokeOpacity={1 - i * 0.2}
          />
        ))}
      </motion.svg>

      <motion.div
        {...pop(0.1, 11)}
        className={`${pill} bottom-[253px] left-[185px]`}
        style={fill}
      >
        {a}
        <Dots count={4} />
      </motion.div>
      <motion.div
        {...pop(0.2, -7)}
        className={`${pill} bottom-[155px] left-[5px]`}
        style={fill}
      >
        {b}
        <Sparkle className="size-12 fill-[#fafafa] text-[#fafafa]" />
      </motion.div>
      <motion.div
        {...pop(0.3, 4)}
        className={`${pill} bottom-[70px] left-[104px]`}
        style={fill}
      >
        {c}
        <ArrowRight className="size-12 text-[#fafafa]" strokeWidth={3} />
      </motion.div>
      <motion.div
        {...pop(0.4)}
        className={`${pill} bottom-[-20px] left-[39px]`}
        style={fill}
      >
        {d}
        <Dots count={3} />
      </motion.div>

      <motion.div
        {...pop(0.5)}
        className="absolute top-[98px] left-[88px] grid size-[107px] place-items-center rounded-full bg-[#fafafa]"
      >
        <Plus className="text-jh-accent size-9" strokeWidth={3} />
      </motion.div>
      <motion.div
        {...pop(0.6)}
        className="absolute bottom-[147px] left-[348px] rounded-[61px] bg-[#f9f9f9] p-9"
      >
        <Bookmark className="fill-jh-accent text-jh-accent size-9" />
      </motion.div>
    </div>
  );
}

/** Wireframe globe with role chips floating over it. 503 x 471 canvas. */
function RolesArt() {
  const places = [
    "top-0 left-[56px]",
    "bottom-[84px] left-[96px]",
    "bottom-0 left-[237px]",
    "top-[55px] left-[234px]",
  ];
  return (
    <div className="relative h-[471px] w-[503px] shrink-0" aria-hidden>
      <motion.svg
        {...pop(0)}
        viewBox="0 0 640 640"
        className="absolute top-[22px] left-1/2 size-[640px] max-w-none -translate-x-1/2"
        fill="none"
        stroke="var(--jh-night-line)"
        strokeWidth="2"
      >
        <circle cx="320" cy="320" r="300" />
        {[70, 150, 230].map((rx) => (
          <ellipse key={`m${rx}`} cx="320" cy="320" rx={rx} ry="300" />
        ))}
        {[-200, -110, 0, 110, 200].map((y) => {
          const half = Math.sqrt(300 * 300 - y * y);
          return (
            <ellipse
              key={`p${y}`}
              cx="320"
              cy={320 + y}
              rx={half}
              ry={half * 0.14}
            />
          );
        })}
      </motion.svg>
      <div className="absolute top-[46px] left-[35px] h-[288px] w-[435px]">
        {bento.roles.chips.map((chip, i) => (
          <motion.span
            key={chip}
            {...pop(0.2 + i * 0.12)}
            className={`bg-jh-accent t-small absolute rounded-[80px] px-5 py-2 font-bold whitespace-nowrap text-[#f9f9f9] shadow-[0_0_0_6px_var(--jh-accent-soft)] ${places[i]}`}
          >
            {chip}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

export function Bento() {
  const card =
    "bg-jh-night-raised rounded-jh-card flex h-[723px] w-full flex-col items-center overflow-hidden pt-14 desk:flex-1";
  return (
    <section className="bg-jh-night tab:p-[120px] flex justify-center p-4">
      <Reveal className="desk:flex-row flex w-full max-w-[1000px] flex-col gap-4">
        <div className={`${card} gap-4`}>
          <CardText {...bento.talent} />
          <TalentArt />
        </div>
        <div className={`${card} gap-[88px]`}>
          <CardText {...bento.roles} />
          <RolesArt />
        </div>
      </Reveal>
    </section>
  );
}
