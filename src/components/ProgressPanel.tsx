"use client";

import { useStore } from "@/context/StoreContext";

type Props = {
  projectId: string;
  progress: number;
};

export function ProgressPanel({ projectId, progress }: Props) {
  const { setProjectProgress } = useStore();
  const done = progress >= 100;

  return (
    <section className="stitch-card animate-fade-up rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Progress
        </h2>
        <span
          className={`text-sm font-medium tabular-nums ${done ? "text-sage-deep" : "text-muted"}`}
        >
          {progress}%{done ? " · done" : ""}
        </span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-mist/80">
        <div
          className="h-full rounded-full bg-sage-deep transition-[width] duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={progress}
        onChange={(e) => setProjectProgress(projectId, Number(e.target.value))}
        className="mt-4 w-full accent-[var(--sage-deep)]"
        aria-label="Project progress percent"
      />
      <p className="mt-1 text-xs text-muted">
        Drag to update. At 100% the project is marked finished.
      </p>
    </section>
  );
}
