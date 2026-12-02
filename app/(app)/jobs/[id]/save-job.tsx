"use client";

import { Bookmark } from "lucide-react";
import { useOptimistic, useTransition } from "react";

import { cn } from "@/lib/utils";

import { setSavedAction } from "../actions";

/** Save / Saved toggle for a job; saved jobs show in the Saved tab on the Jobs page. */
export function SaveJob({ postId, saved: initial }: { postId: string; saved: boolean }) {
  const [saved, setSaved] = useOptimistic(initial);
  const [, start] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() =>
        start(async () => {
          setSaved(!saved);
          await setSavedAction(postId, !saved);
        })
      }
      title={saved ? "Remove from your saved jobs" : "Save for later: it shows in the Saved tab"}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ring-1 transition-colors",
        saved ? "bg-brand-50 text-brand-700 ring-brand-200 hover:bg-brand-100" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50",
      )}
    >
      <Bookmark className={cn("size-4", saved && "fill-current")} />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
