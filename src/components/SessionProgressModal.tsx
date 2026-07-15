"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { formatDurationLong } from "@/lib/format";
import type { Session } from "@/lib/types";

type Props = {
  session: Session;
  currentProgress: number;
  onClose: () => void;
};

export function SessionProgressModal({
  session,
  currentProgress,
  onClose,
}: Props) {
  const { applySessionProgress } = useStore();
  const [progress, setProgress] = useState(currentProgress);
  const [notes, setNotes] = useState(session.notes ?? "");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  function save() {
    applySessionProgress(session.id, progress, notes);
    onClose();
  }

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink/50 px-4 py-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-progress-title"
        className="my-auto w-full max-w-sm rounded-2xl border border-sage/25 bg-cream p-5 shadow-[0_20px_50px_-20px_var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="session-progress-title"
          className="font-[family-name:var(--font-fraunces)] text-xl text-ink"
        >
          End session
        </h2>
        <p className="mt-2 text-sm text-muted">
          Saved {formatDurationLong(session.durationMs)}. Add notes and update
          where this project stands.
        </p>

        <label className="mt-4 block text-sm font-medium text-moss">
          Session notes
          <textarea
            className="field-input mt-1.5 w-full resize-y rounded-xl px-3 py-2"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did you work on?"
          />
        </label>

        <div className="mt-4">
          <div className="flex items-center justify-between text-sm font-medium text-moss">
            <span>Progress</span>
            <span className="tabular-nums text-muted">{progress}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-mist/80">
            <div
              className="h-full rounded-full bg-sage-deep transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="mt-3 w-full accent-[var(--sage-deep)]"
            aria-label="Project progress after this session"
          />
          <p className="mt-1 text-xs text-muted">
            Was {currentProgress}%
            {progress !== currentProgress ? ` → now ${progress}%` : ""}
            {progress >= 100 ? " · marks project finished" : ""}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary rounded-xl px-4 py-2.5 text-base font-medium"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={save}
            className="btn-primary rounded-xl px-4 py-2.5 text-base font-medium"
          >
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
