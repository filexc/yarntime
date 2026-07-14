"use client";

import { useEffect } from "react";
import { PdfScrollViewer } from "@/components/PdfScrollViewer";

type Props = {
  title: string;
  src: string;
  kind: "pdf" | "link";
  onClose: () => void;
};

export function PatternFullscreenViewer({ title, src, kind, onClose }: Props) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex h-dvh max-h-dvh w-full flex-col bg-ink">
      <header className="relative z-10 flex shrink-0 items-center gap-2 border-b border-white/10 bg-ink/95 px-3 py-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] backdrop-blur-sm">
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-xl bg-moss px-3.5 py-2.5 text-sm font-medium text-cream"
        >
          ← Back to project
        </button>
        <p className="min-w-0 flex-1 truncate text-sm text-cream/80">{title}</p>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-cream"
        >
          {kind === "pdf" ? "System view" : "Open tab"}
        </a>
      </header>

      <div className="relative min-h-0 flex-1">
        {kind === "pdf" ? (
          <PdfScrollViewer src={src} />
        ) : (
          <iframe
            title={title}
            src={src}
            className="h-full min-h-0 w-full bg-white"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            referrerPolicy="no-referrer"
          />
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] pt-10">
        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto rounded-full bg-ink/90 px-5 py-3 text-sm font-medium text-cream shadow-lg ring-1 ring-white/20 backdrop-blur-sm"
        >
          ← Back to project
        </button>
      </div>
    </div>
  );
}
