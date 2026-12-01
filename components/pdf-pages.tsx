"use client";

import { FileWarning, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Draws every page of a PDF as an image, fitted to the box width. Phone browsers can't show a PDF
 * inside a page (they only offer an "Open" button), so this renders it with PDF.js.
 */
export function PdfPages({ url, className }: { url: string; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    const box = boxRef.current;
    if (!box) return;
    setState("loading");

    (async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const pdfjs = await import("pdfjs-dist");
        // Drawing runs in PDF.js's background worker so the page stays responsive.
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await res.arrayBuffer()) }).promise;
        // The page box is hidden while loading, so measure the visible wrapper around it.
        const width = wrapRef.current?.clientWidth || 600;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const canvases: HTMLCanvasElement[] = [];

        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const viewport = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = "block h-auto w-full rounded-sm bg-white shadow-sm ring-1 ring-slate-200";
          canvas.setAttribute("aria-label", `Page ${n} of ${pdf.numPages}`);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("No canvas");
          // PDF.js accepts either the canvas or its context depending on the version.
          await page.render({ canvas, canvasContext: context, viewport } as Parameters<typeof page.render>[0]).promise;
          if (cancelled) return;
          canvases.push(canvas);
        }
        if (cancelled) return;
        box.replaceChildren(...canvases);
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div ref={wrapRef} className={className}>
      {state === "loading" ? (
        <p className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin" /> Building your resume…
        </p>
      ) : state === "error" ? (
        <p className="flex flex-col items-center gap-2 px-6 py-24 text-center text-sm text-slate-500">
          <FileWarning className="size-6 text-slate-400" />
          The preview didn&apos;t load. Use Open to see your resume.
        </p>
      ) : null}
      <div ref={boxRef} role="img" aria-label="Resume preview" className={state === "ready" ? "space-y-3" : "hidden"} />
    </div>
  );
}
