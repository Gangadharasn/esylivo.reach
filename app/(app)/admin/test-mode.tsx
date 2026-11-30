"use client";

import { FlaskConical, Loader2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";

import { cn } from "@/lib/utils";

import { setTestModeAction } from "./actions";

export function TestModeCard({ on, email }: { on: boolean; email: string }) {
  const [optimistic, setOptimistic] = useOptimistic(on);
  const [pending, start] = useTransition();

  const toggle = () =>
    start(async () => {
      setOptimistic(!optimistic);
      await setTestModeAction(!optimistic);
    });

  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 rounded-2xl p-5 ring-1 sm:flex-row sm:items-center sm:justify-between",
        optimistic ? "bg-amber-50 ring-amber-300" : "bg-white ring-slate-200",
      )}
    >
      <div className="flex gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", optimistic ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-500")}>
          <FlaskConical className="size-5" />
        </span>
        <div>
          <p className="font-semibold text-slate-900">
            Test mode {optimistic ? <span className="ml-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">ON</span> : <span className="ml-1 text-sm font-medium text-slate-400">off</span>}
          </p>
          <p className="mt-0.5 max-w-2xl text-sm text-slate-600">
            For internal testing on your account only. Every application you send (manually or by auto-apply) goes to <strong>{email}</strong> instead of
            the recruiter, with the tailored resume attached and the real recipient shown in the subject. Jobs stay in “To apply”. Other users are never
            affected.
          </p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={optimistic}
        aria-label="Test mode"
        onClick={toggle}
        disabled={pending}
        className={cn(
          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-70",
          optimistic ? "bg-amber-500" : "bg-slate-300",
        )}
      >
        <span className={cn("inline-flex size-6 items-center justify-center rounded-full bg-white shadow transition-transform", optimistic ? "translate-x-7" : "translate-x-1")}>
          {pending ? <Loader2 className="size-3.5 animate-spin text-slate-500" /> : null}
        </span>
      </button>
    </div>
  );
}
