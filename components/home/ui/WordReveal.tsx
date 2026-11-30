"use client";

import { motion } from "motion/react";
import type { ElementType } from "react";

/**
 * Heading whose words rise in one after another.
 * `lines` lets a heading break at fixed points; each line is revealed in order.
 * The full text stays in the DOM as normal words, so screen readers read it as one heading.
 */
export function WordReveal({
  as: Tag = "h2",
  lines,
  className,
  delay = 0,
}: {
  as?: ElementType;
  lines: string[];
  className?: string;
  delay?: number;
}) {
  let index = 0;
  return (
    <Tag className={className}>
      {lines.map((line, li) => (
        <span key={li} className="block">
          {line.split(" ").map((word, wi) => {
            const i = index++;
            return (
              <motion.span
                key={wi}
                className="inline-block"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.6,
                  delay: delay + i * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {word}
                {wi < line.split(" ").length - 1 ? " " : ""}
              </motion.span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
