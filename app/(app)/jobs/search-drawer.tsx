"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { PreferencesForm, type Prefs } from "./preferences-form";

/** Other parts of the page (e.g. the empty jobs list) open the drawer by dispatching this event. */
export const OPEN_SEARCH_SETTINGS = "open-search-settings";

const FIRST_STEPS = [
  ["Add the job titles you want", "One per line, like “Backend Developer”. Leave empty to use your profile headline and skills."],
  ["Pick where to search", "LinkedIn, Naukri, Indeed and Foundit. Fewer sites cost less credit."],
  ["Save & search", "We search now and every few hours after. New jobs appear on this page."],
] as const;

/** Small "Search settings" button that slides the job search preferences in from the right. */
export function SearchDrawer({
  p,
  openByDefault = false,
  firstTime = false,
  iconOnly = false,
}: {
  p: Prefs;
  openByDefault?: boolean;
  /** No search has ever run: open with a short how-it-works intro. */
  firstTime?: boolean;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(openByDefault);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_SEARCH_SETTINGS, show);
    return () => window.removeEventListener(OPEN_SEARCH_SETTINGS, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search settings"
        title="Search settings: keywords, job sites, location"
        className={
          iconOnly
            ? "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 hover:text-slate-900"
            : "inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50"
        }
      >
        <SlidersHorizontal className={iconOnly ? "size-4" : "size-4 text-slate-500"} />
        {iconOnly ? null : "Search settings"}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="search-drawer-title">
          <button type="button" aria-label="Close" tabIndex={-1} onClick={close} className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />
          <div className="animate-drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="search-drawer-title" className="font-semibold tracking-tight text-slate-900">
                  {firstTime ? "Set up your job search" : "What jobs should we look for?"}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {firstTime ? "Three quick steps, then jobs start arriving." : "Saving starts a new search with these settings."}
                </p>
              </div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {firstTime ? (
                <ol className="mx-5 mt-5 space-y-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
                  {FIRST_STEPS.map(([title, text], i) => (
                    <li key={title} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                      <span className="text-sm">
                        <span className="block font-semibold text-slate-900">{title}</span>
                        <span className="text-slate-600">{text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : null}
              <PreferencesForm p={p} bare onSearchStarted={close} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Opens the search settings drawer from anywhere on the Jobs page. */
export function OpenSearchSettingsButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_SETTINGS))} className={className}>
      {children}
    </button>
  );
}
