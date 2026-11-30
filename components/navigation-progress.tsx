"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/**
 * Thin gradient bar at the top of the window while a page is loading. Starts when the
 * user clicks an internal link or submits a GET form (the Jobs filters), and finishes
 * when the URL changes.
 */
export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}

function Bar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.forEach((t) => window.clearInterval(t));
    timers.current = [];
  };

  // Finish whenever the URL actually changes.
  const url = `${pathname}?${searchParams}`;
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    clear();
    setProgress(100);
    timers.current.push(window.setTimeout(() => setVisible(false), 250));
    timers.current.push(window.setTimeout(() => setProgress(0), 550));
  }, [url]);

  useEffect(() => {
    const start = () => {
      clear();
      setVisible(true);
      setProgress(12);
      // Creep toward 90% so it always looks alive, never "done" before it is.
      timers.current.push(window.setInterval(() => setProgress((p) => (p < 90 ? p + (90 - p) * 0.08 : p)), 200));
      // Give up quietly if the navigation never completes (e.g. it errored).
      timers.current.push(
        window.setTimeout(() => {
          clear();
          setVisible(false);
          setProgress(0);
        }, 20_000),
      );
    };

    const sameAsCurrent = (target: URL) =>
      target.pathname === window.location.pathname && target.search === window.location.search;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const target = new URL(a.href, window.location.href);
      if (target.origin !== window.location.origin || sameAsCurrent(target)) return;
      start();
    };

    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (e.defaultPrevented || form.method.toLowerCase() !== "get") return;
      const target = new URL(form.action || window.location.href, window.location.href);
      target.search = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      if (!sameAsCurrent(target)) start();
    };

    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
      clear();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className="h-full rounded-r-full bg-gradient-to-r from-brand-500 via-fuchsia-500 to-pink-500 shadow-[0_0_10px_rgb(168_85_247/0.7)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
