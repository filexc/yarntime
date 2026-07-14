"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
};

/**
 * Renders every PDF page scaled to the container width.
 * Mobile Safari iframes often only show page 1 — this uses pdf.js instead.
 */
export function PdfScrollViewer({ src }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const canvases: HTMLCanvasElement[] = [];

    async function render() {
      setLoading(true);
      setError(null);
      setPageCount(0);

      const container = containerRef.current;
      if (!container) return;
      container.replaceChildren();

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();

        const loadingTask = pdfjs.getDocument({ url: src, withCredentials: false });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        setPageCount(pdf.numPages);
        const width = container.clientWidth || window.innerWidth;
        // Retina phones are 2–3×; without this, pages look soft when stretched.
        const dpr = Math.min(window.devicePixelRatio || 1, 3);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const unscaled = page.getViewport({ scale: 1 });
          const scale = width / unscaled.width;
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.className = "mb-2 w-full bg-white shadow-sm last:mb-0";
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          container.appendChild(canvas);
          canvases.push(canvas);

          const context = canvas.getContext("2d");
          if (!context) continue;
          await page.render({
            canvasContext: context,
            viewport,
            canvas,
            ...(dpr !== 1 ? { transform: [dpr, 0, 0, dpr, 0, 0] } : {}),
          }).promise;
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : "Couldn’t render this PDF on this device.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void render();

    return () => {
      cancelled = true;
      for (const canvas of canvases) canvas.remove();
    };
  }, [src]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-wool-deep">
      {loading && (
        <p className="px-4 py-6 text-center text-sm text-muted">Loading PDF…</p>
      )}
      {error && (
        <div className="space-y-3 px-4 py-6 text-center">
          <p className="text-sm text-danger">{error}</p>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-xl bg-moss px-4 py-2 text-sm font-medium text-cream"
          >
            Open in system viewer
          </a>
        </div>
      )}
      {!loading && !error && pageCount > 0 && (
        <p className="shrink-0 px-3 py-2 text-center text-[11px] text-muted">
          {pageCount} page{pageCount === 1 ? "" : "s"} · scroll to read
        </p>
      )}
      <div
        ref={containerRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-0 pb-[env(safe-area-inset-bottom)]"
      />
    </div>
  );
}
