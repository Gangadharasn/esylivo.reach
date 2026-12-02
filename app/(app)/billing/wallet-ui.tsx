"use client";

import { CreditCard, Loader2, Plus, ShieldCheck, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { TOPUP_MAX_UNITS, TOPUP_UNIT_USD, topupUnits } from "@/lib/pricing";
import { cn } from "@/lib/utils";

import { addCreditAction } from "./actions";

/** Anything on the page (or the sidebar link to #add-credit) opens the dialog with this event. */
const OPEN_ADD_CREDIT = "open-add-credit";

export function openAddCredit(amountUsd?: number) {
  window.dispatchEvent(new CustomEvent(OPEN_ADD_CREDIT, { detail: amountUsd }));
}

const DIALOG_AMOUNTS = [10, 20, 30, 50, 75, 100, 200, 500].map((n) => (n / 10) * TOPUP_UNIT_USD);
const MAX_USD = TOPUP_UNIT_USD * TOPUP_MAX_UNITS;
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

/** "Add credit" button for the balance card. */
export function AddCreditButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => openAddCredit()}
      className={cn("inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700", className)}
    >
      <Plus className="size-4" /> Add credit
    </button>
  );
}

export type QuickOption = { usd: number; estimate: string; recommended: boolean };

/** Four amounts with how long each would last; the button opens the dialog with the pick filled in. */
export function QuickRecharge({ options }: { options: QuickOption[] }) {
  const [picked, setPicked] = useState(options.find((o) => o.recommended)?.usd ?? options[1]?.usd ?? options[0].usd);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Quick recharge amount">
        {options.map((o) => {
          const on = picked === o.usd;
          return (
            <button
              key={o.usd}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(o.usd)}
              className={cn(
                "relative rounded-xl p-3.5 text-left ring-1 transition-colors",
                on ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-slate-200 hover:ring-slate-300",
              )}
            >
              {o.recommended ? (
                <span className="mb-1.5 inline-block rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Recommended</span>
              ) : null}
              <span className="block text-lg font-semibold tabular-nums text-slate-900">{money(o.usd)}</span>
              <span className="block text-xs text-slate-500">{o.estimate}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => openAddCredit(picked)}
        className="mt-4 w-full rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/20 hover:brightness-105"
      >
        Add {money(picked)} credit
      </button>
    </div>
  );
}

/** The "Add credit to wallet" dialog: quick amounts, a custom amount, a summary and the payment hand-off. */
export function AddCreditDialog({ testMode }: { testMode: boolean }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const closeRef = useRef<HTMLButtonElement>(null);
  const valid = topupUnits(amount) > 0;

  useEffect(() => {
    const show = (e: Event) => {
      const preset = (e as CustomEvent<number | undefined>).detail;
      setAmount(preset && topupUnits(preset) ? preset : DIALOG_AMOUNTS[1]);
      setCustom("");
      setError(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_ADD_CREDIT, show);
    // The sidebar's "Add credit" card links to /billing#add-credit.
    if (window.location.hash === "#add-credit") show(new CustomEvent(OPEN_ADD_CREDIT));
    return () => window.removeEventListener(OPEN_ADD_CREDIT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, pending]);

  if (!open) return null;

  const pay = () =>
    start(async () => {
      setError(null);
      const r = await addCreditAction(amount);
      if (r?.error) setError(r.error);
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="add-credit-title">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={() => !pending && setOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <h2 id="add-credit-title" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900">
            <Wallet className="size-5 text-brand-600" /> Add credit to wallet
          </h2>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} disabled={pending} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 pb-6">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Quick select amount</p>
            <div className="grid grid-cols-4 gap-2">
              {DIALOG_AMOUNTS.map((v) => {
                const on = !custom && amount === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setCustom("");
                      setAmount(v);
                    }}
                    className={cn(
                      "rounded-lg py-2.5 text-sm font-semibold tabular-nums ring-1 transition-colors",
                      on ? "bg-ink text-white ring-ink" : "bg-white text-slate-800 ring-slate-200 hover:ring-slate-300",
                    )}
                  >
                    {money(v)}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Custom amount (USD)</span>
            <span className="mt-2 flex items-center rounded-xl bg-white ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-400">
              <span className="pl-3.5 text-slate-400">$</span>
              <input
                inputMode="numeric"
                value={custom}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 5);
                  setCustom(digits);
                  setAmount(Number(digits) || 0);
                }}
                placeholder="Enter amount"
                className="w-full bg-transparent px-2 py-2.5 text-base text-slate-900 outline-none sm:text-sm"
              />
            </span>
            <span className={cn("mt-1.5 block text-xs", custom && !valid ? "text-red-600" : "text-slate-500")}>
              Minimum {money(TOPUP_UNIT_USD)}, in steps of {money(TOPUP_UNIT_USD)}, up to {money(MAX_USD)}.
            </span>
          </label>

          <dl className="divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 text-sm ring-1 ring-slate-100">
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Amount</dt>
              <dd className="font-medium tabular-nums text-slate-900">{valid ? money(amount) : "—"}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Tax</dt>
              <dd className="text-slate-500">{testMode ? "None (test mode)" : "Added at checkout if it applies"}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="font-semibold text-slate-900">Credit added to your wallet</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{valid ? money(amount) : "—"}</dd>
            </div>
          </dl>

          <div className="flex gap-3 rounded-xl bg-brand-50 px-4 py-3 text-sm ring-1 ring-brand-100">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <div>
              <p className="font-medium text-brand-900">{testMode ? "Test mode: no payment is taken" : "Payment is processed by Dodo Payments"}</p>
              <p className="text-brand-800/80">
                {testMode ? "The credit is added straight away." : "You'll go to Dodo's secure checkout page. One-time payment; nothing renews."}
              </p>
            </div>
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setOpen(false)} disabled={pending} className="rounded-xl py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              onClick={pay}
              disabled={!valid || pending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />} Proceed to payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export type SpendDay = { label: string; spentUsd: number; searches: number };

/** Daily spend as thin bars on a recessive grid, with a tooltip per day. */
export function SpendChart({ days }: { days: SpendDay[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.spentUsd), 0);
  // A round top for the axis: 1, 2 or 5 × a power of ten.
  const top = max > 0 ? (() => {
    const p = 10 ** Math.floor(Math.log10(max));
    return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max;
  })() : 1;
  const ticks = [0, 0.5, 1].map((f) => top * f);
  const fmt = (n: number) => (n >= 10 || n === 0 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`);

  return (
    <div>
      <div className="relative h-56 pl-10">
        {/* Grid and y-axis */}
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex translate-y-1/2 items-center" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="w-9 pr-2 text-right text-[11px] tabular-nums text-slate-400">{fmt(t)}</span>
            <span className={cn("h-px flex-1", t === 0 ? "bg-slate-300" : "bg-slate-100")} />
          </div>
        ))}
        {/* Bars */}
        <div className="absolute inset-y-0 left-10 right-0 flex items-end gap-[2px]">
          {days.map((d, i) => (
            <div
              key={d.label}
              className="group relative flex h-full flex-1 items-end"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover((h) => (h === i ? null : h))}
            >
              <div
                className={cn("w-full rounded-t-[4px] transition-colors", d.spentUsd > 0 ? (hover === i ? "bg-brand-700" : "bg-brand-500") : "")}
                style={{ height: d.spentUsd > 0 ? `max(3px, ${(d.spentUsd / top) * 100}%)` : 0 }}
              />
              {hover === i ? (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg">
                  <p className="font-semibold">{d.label}</p>
                  <p className="tabular-nums text-white/80">
                    {fmt(d.spentUsd)} · {d.searches} search{d.searches === 1 ? "" : "es"}
                  </p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {/* X-axis: every 5th day */}
      <div className="mt-2 flex gap-[2px] pl-10">
        {days.map((d, i) => (
          <span key={d.label} className="flex-1 whitespace-nowrap text-center text-[10px] text-slate-400">
            {i % 5 === 0 || i === days.length - 1 ? d.label : ""}
          </span>
        ))}
      </div>
      {/* Same data as a table for screen readers */}
      <table className="sr-only">
        <caption>Credit spent per day</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>Spent</th>
            <th>Searches</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{fmt(d.spentUsd)}</td>
              <td>{d.searches}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type DonutSlice = { label: string; value: number; display: string; color: string; hint?: string };

/**
 * A ring chart with a total in the middle and a legend beside it. Slices are separated by a
 * small gap; hovering a slice or its legend row highlights it and shows it in the middle.
 */
export function Donut({
  slices,
  center,
  centerHint,
}: {
  slices: DonutSlice[];
  center: string;
  centerHint: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  const shown = slices.filter((s) => s.value > 0).length;
  const gap = shown > 1 ? 2.5 : 0;
  let offset = 0;
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  const active = hover !== null ? slices[hover] : null;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${centerHint}: ${center}`}>
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="12" className="stroke-slate-100" />
          {total > 0
            ? slices.map((s, i) => {
                const len = (s.value / total) * C;
                const dash = Math.max(0, len - gap);
                const el =
                  s.value > 0 ? (
                    <circle
                      key={s.label}
                      cx="50"
                      cy="50"
                      r={R}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={hover === i ? 14 : 12}
                      strokeDasharray={`${dash} ${C - dash}`}
                      strokeDashoffset={-offset}
                      className="cursor-pointer transition-[stroke-width,opacity]"
                      style={{ opacity: hover === null || hover === i ? 1 : 0.35 }}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                    />
                  ) : null;
                offset += len;
                return el;
              })
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold tabular-nums text-slate-900">{active ? active.display : center}</span>
          <span className="mt-0.5 max-w-24 text-[11px] leading-tight text-slate-500">{active ? `${active.label} · ${pct(active.value)}%` : centerHint}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-2.5">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={cn("flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors", hover === i && "bg-slate-50")}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-800">{s.label}</span>
              {s.hint ? <span className="block truncate text-xs text-slate-500">{s.hint}</span> : null}
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold tabular-nums text-slate-900">{s.display}</span>
              <span className="block text-xs tabular-nums text-slate-500">{pct(s.value)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
