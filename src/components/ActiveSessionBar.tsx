"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/SessionIcons";
import { useStore } from "@/context/StoreContext";
import { formatDuration } from "@/lib/format";

/** Compact bar while a timer is running — links back to the project page. */
export function ActiveSessionBar() {
  const {
    ready,
    activeTimers,
    pauseTimer,
    resumeTimer,
    getLiveElapsedMs,
    getProject,
  } = useStore();
  const [tick, setTick] = useState(0);

  const active = Object.values(activeTimers).find(
    (t) => t.state === "running" || t.state === "paused",
  );
  const project = active ? getProject(active.projectId) : undefined;

  useEffect(() => {
    if (!active || active.state !== "running") return;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [active]);

  void tick;

  if (!ready || !active || !project) return null;

  const elapsed = getLiveElapsedMs(active.projectId);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-full border border-sage/30 bg-ink px-3 py-2 text-cream shadow-lg">
        <Link
          href={`/projects/${active.projectId}`}
          className="min-w-0 flex-1 text-left"
        >
          <p className="truncate text-sm font-medium">{project.name}</p>
          <p className="tabular-nums text-xs text-cream/70">
            {formatDuration(elapsed)}
            {active.state === "paused" ? " · paused" : ""}
          </p>
        </Link>
        {active.state === "running" ? (
          <button
            type="button"
            onClick={() => pauseTimer(active.projectId)}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-moss p-2.5 text-cream"
            aria-label="Pause session"
          >
            <PauseIcon className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => resumeTimer(active.projectId)}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-moss p-2.5 text-cream"
            aria-label="Resume session"
          >
            <PlayIcon className="h-4 w-4" />
          </button>
        )}
        <Link
          href={`/projects/${active.projectId}`}
          className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium"
        >
          Open
        </Link>
      </div>
    </div>
  );
}
