"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui";

// Shown when a page crashes, instead of a blank screen.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-red-50 ring-1 ring-red-100">
        <AlertTriangle className="size-6 text-red-500" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Sorry, this page didn&apos;t load. Try again, and if it keeps happening, let us know.
        {error.digest ? <span className="mt-1 block font-mono text-xs text-slate-400">Ref: {error.digest}</span> : null}
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="gradient" onClick={reset}>
          <RotateCcw className="size-4" /> Try again
        </Button>
        <Link href="/dashboard" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
