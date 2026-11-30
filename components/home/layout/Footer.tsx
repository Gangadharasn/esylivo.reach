import Link from "next/link";

import { footer } from "@/components/home/content";

import { Logo } from "./Logo";

export function Footer() {
  const linkClass = "t-body text-jh-surface transition-colors hover:text-jh-accent";
  return (
    <footer className="relative z-10 flex justify-center bg-jh-night px-5 py-20 tab:px-20 desk:px-[120px]">
      <div className="flex w-full max-w-[1000px] flex-col gap-24">
        <div className="flex flex-col items-start justify-between gap-16 tab:flex-row tab:items-center">
          <Logo size="lg" />
          <div className="flex flex-col gap-10 tab:flex-row tab:gap-14">
            {[footer.links, footer.account].map((group, i) => (
              <ul key={i} className="flex flex-col gap-5">
                {group.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={linkClass}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 tab:flex-row">
          <p className="t-small text-jh-surface">
            © {new Date().getFullYear()} Esylivo. All rights reserved.
          </p>
          <p className="t-small text-jh-subtle">{footer.legal}</p>
        </div>
      </div>
    </footer>
  );
}
