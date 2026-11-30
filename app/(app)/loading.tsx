import { Loader2 } from "lucide-react";

// Shown instantly while an app page loads its data, so a click never feels ignored.
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Loading…</span>

      <div className="mb-8 flex items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-7 w-56 rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-[70vw] rounded-md bg-slate-100" />
        </div>
        <div className="hidden h-10 w-32 rounded-xl bg-slate-200 sm:block" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
            <div className="size-10 rounded-xl bg-slate-100" />
            <div className="mt-4 h-7 w-16 rounded-md bg-slate-200" />
            <div className="mt-2 h-3.5 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {[0, 1].map((card) => (
          <div key={card} className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <div className="border-b border-slate-100 px-5 py-4">
              <div className="h-4 w-40 rounded bg-slate-200" />
            </div>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3 border-b border-slate-50 px-5 py-3.5 last:border-0">
                <div className="size-9 shrink-0 rounded-full bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-3/4 rounded bg-slate-200" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
                <div className="h-5 w-12 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="pointer-events-none fixed bottom-24 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-lift ring-1 ring-slate-200 md:bottom-8">
        <Loader2 className="size-4 animate-spin text-brand-600" /> Loading…
      </div>
    </div>
  );
}
