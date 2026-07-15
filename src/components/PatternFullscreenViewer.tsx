"use client";

import { useEffect, useMemo, useState } from "react";
import { PdfScrollViewer } from "@/components/PdfScrollViewer";

type Props = {
  title: string;
  src: string;
  kind: "pdf" | "link";
  onClose: () => void;
  backLabel?: string;
};

function isBlockedEmbedHost(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return (
      host === "youtube.com" ||
      host === "youtu.be" ||
      host === "m.youtube.com" ||
      host === "vimeo.com" ||
      host === "instagram.com" ||
      host === "tiktok.com" ||
      host === "facebook.com" ||
      host === "fb.watch" ||
      host === "x.com" ||
      host === "twitter.com" ||
      host === "pinterest.com" ||
      host === "pin.it"
    );
  } catch {
    return false;
  }
}

export function PatternFullscreenViewer({
  title,
  src,
  kind,
  onClose,
  backLabel = "← Back",
}: Props) {
  const blocked = kind === "link" && isBlockedEmbedHost(src);
  const [iframeFailed, setIframeFailed] = useState(blocked);

  useEffect(() => {
    setIframeFailed(blocked);
  }, [blocked, src]);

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

  const showFallback = kind === "link" && (blocked || iframeFailed);

  const fallbackHint = useMemo(() => {
    if (blocked) {
      return "This site (like YouTube) blocks in-app viewing. Open it in your browser instead.";
    }
    return "This page couldn’t load in the app. Open it in your browser instead.";
  }, [blocked]);

  return (
    <div className="fixed inset-0 z-[120] flex h-dvh max-h-dvh w-full flex-col bg-ink">
      <header className="relative z-20 flex shrink-0 items-center gap-2 border-b border-white/10 bg-ink px-3 py-2.5 pt-[max(0.65rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-xl bg-moss px-3.5 py-2.5 text-sm font-medium text-cream"
        >
          {backLabel}
        </button>
        <p className="min-w-0 flex-1 truncate text-sm text-cream/80">{title}</p>
        {kind === "link" && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-cream"
          >
            Open tab
          </a>
        )}
        {kind === "pdf" && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-cream"
          >
            System view
          </a>
        )}
      </header>

      <div className="relative min-h-0 flex-1 bg-cream">
        {kind === "pdf" ? (
          <PdfScrollViewer src={src} />
        ) : showFallback ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="max-w-sm text-base text-ink">{fallbackHint}</p>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary rounded-xl px-5 py-3 text-sm font-medium"
            >
              Open in browser
            </a>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium"
            >
              {backLabel}
            </button>
          </div>
        ) : (
          <iframe
            title={title}
            src={src}
            className="h-full min-h-0 w-full bg-white"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            referrerPolicy="no-referrer"
            onError={() => setIframeFailed(true)}
          />
        )}
      </div>

      <div className="relative z-20 flex shrink-0 justify-center gap-2 border-t border-white/10 bg-ink px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-moss px-5 py-3 text-sm font-medium text-cream"
        >
          {backLabel}
        </button>
        {kind === "link" && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white/10 px-5 py-3 text-sm font-medium text-cream"
          >
            Open in browser
          </a>
        )}
      </div>
    </div>
  );
}
