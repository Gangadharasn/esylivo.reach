"use client";

import { CheckCircle2, Download, Loader2, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { downloadResumeAction } from "@/app/(app)/resume/actions";
import { cn } from "@/lib/utils";

/**
 * Downloads the clean resume PDF. The first download of each version uses credit (shown on the
 * button); re-downloading the same version is free. Without enough credit it offers to add some.
 */
export function DownloadResume({
  postId,
  template,
  price,
  label = "Download",
  className,
}: {
  postId: string;
  template?: string;
  /** Formatted price, e.g. "$0.50". */
  price: string;
  label?: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ text: string; needCredit?: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // Close the note on a click outside it or on Escape; a "done" note also fades on its own.
  useEffect(() => {
    if (!note) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setNote(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setNote(null);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    const timer = note.needCredit ? undefined : setTimeout(() => setNote(null), 4000);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
      clearTimeout(timer);
    };
  }, [note]);

  const go = () =>
    start(async () => {
      setNote(null);
      const r = await downloadResumeAction(postId, template);
      if (!r.ok) {
        setNote({ text: r.error, needCredit: r.needCredit });
        return;
      }
      setNote({ text: r.charged ? `${price} used from your wallet.` : "You already paid for this version, so it's free." });
      window.location.href = r.url;
    });

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={go}
        disabled={pending}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-60",
          className,
        )}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {label}
        <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-xs font-medium">{price}</span>
      </button>
      {note ? (
        <div role="status" className="absolute right-0 top-full z-20 mt-2 w-72 rounded-2xl bg-white p-4 text-left shadow-xl ring-1 ring-slate-200">
          {note.needCredit ? (
            <>
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Wallet className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">Add credit to download</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{note.text} The preview stays free.</p>
                </div>
                <button type="button" onClick={() => setNote(null)} aria-label="Close" className="-m-1 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                  <X className="size-4" />
                </button>
              </div>
              <Link
                href="/billing#add-credit"
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Add credit
              </Link>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              {note.text}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
