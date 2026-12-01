"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PreferencesForm, type Prefs } from "./preferences-form";

/** Small "Search settings" button that slides the job search preferences in from the right. */
export function SearchDrawer({ p, openByDefault = false, iconOnly = false }: { p: Prefs; openByDefault?: boolean; iconOnly?: boolean }) {
  const [open, setOpen] = useState(openByDefault);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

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
          <button type="button" aria-label="Close" tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />
          <div className="animate-drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="search-drawer-title" className="font-semibold tracking-tight text-slate-900">
                  What jobs should we look for?
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">Saving starts a new search with these settings.</p>
              </div>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <PreferencesForm p={p} bare />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
