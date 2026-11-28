"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/home/ui/Button";
import { nav } from "@/components/home/content";

/**
 * Fixed header with a dark-to-clear gradient behind it. Text stays white over
 * dark sections; once the page is past the hero it switches to a light bar.
 */
export function Header() {
  const [overHero, setOverHero] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () =>
      setOverHero(window.scrollY < window.innerHeight - 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const dark = overHero;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        dark ? "" : "border-jh-line-soft bg-jh-surface/85 border-b backdrop-blur-md"
      }`}
      style={
        dark
          ? {
              background:
                "linear-gradient(180deg, rgb(0 0 0) -130%, rgb(0 0 0 / 0) 100%)",
            }
          : undefined
      }
    >
      <div className="tab:px-20 desk:px-6 desk:py-6 flex items-center justify-between px-4 py-4">
        <Logo tone={dark ? "light" : "dark"} />

        <nav aria-label="Main" className="desk:flex hidden items-center gap-6">
          <div className="flex items-center gap-2">
            {nav.links.map((l) => (
              <Button
                key={l.href}
                href={l.href}
                variant="ghost"
                className={`h-auto! px-3! py-2 ${dark ? "" : "text-jh-ink!"}`}
              >
                {l.label}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              href={nav.login.href}
              variant={dark ? "outline-dark" : "outline-light"}
              className="h-auto! w-[103px] py-2"
            >
              {nav.login.label}
            </Button>
            <Button
              href={nav.cta.href}
              variant="primary"
              className="h-auto! w-[103px] px-3! py-2"
            >
              {nav.cta.label}
            </Button>
          </div>
        </nav>

        <button
          type="button"
          className={`desk:hidden grid size-10 place-items-center rounded-full ${
            dark ? "text-white" : "text-jh-ink"
          }`}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(true)}
        >
          <Menu className="size-6" />
        </button>
      </div>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="bg-jh-night desk:hidden fixed inset-0 z-50 flex flex-col gap-16 p-4"
        >
          <div className="flex items-center justify-between">
            <Logo />
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-white"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              autoFocus
            >
              <X className="size-6" />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex flex-col gap-2">
            {nav.links.map((l) => (
              <Button
                key={l.href}
                href={l.href}
                variant="ghost"
                onClick={() => setOpen(false)}
                className="h-12! w-full"
              >
                {l.label}
              </Button>
            ))}
          </nav>
          <div className="flex flex-col gap-2">
            <Button
              href={nav.login.href}
              variant="outline-dark"
              className="h-12! w-full"
            >
              {nav.login.label}
            </Button>
            <Button
              href={nav.cta.href}
              variant="light"
              className="h-12! w-full"
            >
              {nav.cta.label}
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
