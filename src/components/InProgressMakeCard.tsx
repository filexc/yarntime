"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PauseIcon, PlayIcon } from "@/components/SessionIcons";
import { useStore } from "@/context/StoreContext";
import { formatDurationLong } from "@/lib/format";
import { patternKey } from "@/lib/patternKey";
import type { Project } from "@/lib/types";

type Props = {
  project: Project;
  /** Wider vertical list card vs compact horizontal strip card. */
  compact?: boolean;
};

export function InProgressMakeCard({ project, compact = false }: Props) {
  const router = useRouter();
  const {
    activeTimers,
    getTotalMsForProject,
    startTimer,
    pauseTimer,
    resumeTimer,
  } = useStore();

  const timer = activeTimers[project.id];
  const timing = timer?.state === "running" || timer?.state === "paused";
  const totalMs = getTotalMsForProject(project.id);

  function goToSession(start = false) {
    if (start && (!timer || timer.state === "idle")) {
      startTimer(project.id);
    }
    router.push(`/projects/${project.id}`);
  }

  return (
    <div
      className={[
        "stitch-card rounded-2xl p-3 sm:p-4",
        compact ? "w-[16.5rem] shrink-0" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-2">
        <Link
          href={`/patterns/${encodeURIComponent(patternKey(project))}`}
          className="min-w-0 flex-1"
        >
          <p className="truncate font-medium text-ink">{project.name}</p>
          <p className="mt-0.5 text-xs text-muted">
            {project.progress}% complete
            {totalMs > 0 ? ` · ${formatDurationLong(totalMs)}` : ""}
            {timing ? " · timing" : ""}
          </p>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 self-center">
          {!timing && (
            <button
              type="button"
              onClick={() => goToSession(true)}
              className="inline-flex items-center justify-center rounded-full bg-moss p-2.5 text-cream"
              aria-label={`Start session for ${project.name}`}
            >
              <PlayIcon className="h-4 w-4" />
            </button>
          )}
          {timer?.state === "running" && (
            <button
              type="button"
              onClick={() => pauseTimer(project.id)}
              className="inline-flex items-center justify-center rounded-full bg-moss p-2.5 text-cream"
              aria-label="Pause session"
            >
              <PauseIcon className="h-4 w-4" />
            </button>
          )}
          {timer?.state === "paused" && (
            <button
              type="button"
              onClick={() => resumeTimer(project.id)}
              className="inline-flex items-center justify-center rounded-full bg-moss p-2.5 text-cream"
              aria-label="Resume session"
            >
              <PlayIcon className="h-4 w-4" />
            </button>
          )}
          {timing && (
            <button
              type="button"
              onClick={() => goToSession(false)}
              className="rounded-full bg-field px-3 py-2 text-xs font-medium text-ink"
            >
              Open
            </button>
          )}
        </div>
      </div>
      <Link
        href={`/patterns/${encodeURIComponent(patternKey(project))}`}
        className="mt-2 block"
      >
        <div className="h-1.5 overflow-hidden rounded-full bg-mist/80">
          <div
            className="h-full rounded-full bg-sage"
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </Link>
    </div>
  );
}
