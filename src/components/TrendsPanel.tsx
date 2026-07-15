"use client";

import { useMemo } from "react";
import { formatDurationLong, rangeCutoff, sessionsInRange } from "@/lib/format";
import { averageMsPerDay, currentStreak, longestStreak } from "@/lib/streak";
import type { Project, Session, TrendsRange } from "@/lib/types";

type Props = {
  projects: Project[];
  sessions: Session[];
  range: TrendsRange;
  onRangeChange: (range: TrendsRange) => void;
};

const RANGE_OPTIONS: { value: TrendsRange; label: string }[] = [
  { value: "7d", label: "Past 7 days" },
  { value: "30d", label: "Past 30 days" },
  { value: "all", label: "All time" },
];

export function TrendsPanel({
  projects,
  sessions,
  range,
  onRangeChange,
}: Props) {
  const stats = useMemo(() => {
    const scopedSessions = sessionsInRange(sessions, range);
    const totalTimeMs = scopedSessions.reduce((sum, s) => sum + s.durationMs, 0);
    const sessionCount = scopedSessions.length;
    const cutoff = rangeCutoff(range);
    const completedCount = projects.filter((p) => {
      if (!p.completedAt && p.status !== "finished") return false;
      const completedAt = p.completedAt ?? p.updatedAt;
      if (!cutoff) return true;
      return new Date(completedAt).getTime() >= cutoff.getTime();
    }).length;

    const avgSessionMs = sessionCount > 0 ? totalTimeMs / sessionCount : 0;
    const avgPerDayMs = averageMsPerDay(sessions, range);
    const streakNow = currentStreak(sessions);
    const streakBest = longestStreak(sessions, range);

    return {
      totalTimeMs,
      sessionCount,
      completedCount,
      avgSessionMs,
      avgPerDayMs,
      streakNow,
      streakBest,
    };
  }, [projects, sessions, range]);

  const tiles = [
    {
      label: "Total time",
      value: formatDurationLong(stats.totalTimeMs),
      hint: "Logged crafting time",
    },
    {
      label: "Avg per day",
      value: stats.totalTimeMs
        ? formatDurationLong(stats.avgPerDayMs)
        : "—",
      hint:
        range === "all"
          ? "Average on days you crafted"
          : "Average across days in this range",
    },
    {
      label: "Sessions",
      value: String(stats.sessionCount),
      hint: "Sessions logged",
    },
    {
      label: "Completed",
      value: String(stats.completedCount),
      hint:
        range === "all" ? "Finished projects" : "Completed in this range",
    },
    {
      label: "Avg per session",
      value: stats.sessionCount
        ? formatDurationLong(stats.avgSessionMs)
        : "—",
      hint: "Average time spent per session logged",
    },
    {
      label: "Streak",
      value: `${stats.streakNow} day${stats.streakNow === 1 ? "" : "s"}`,
      hint: `Current · best ${stats.streakBest} in range`,
    },
  ];

  return (
    <section className="stitch-card animate-fade-up-delay-1 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Trends
        </h2>
        <div
          className="field-box flex rounded-xl p-0.5"
          role="group"
          aria-label="Trends time range"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onRangeChange(opt.value)}
                className={[
                  "rounded-[10px] px-2.5 py-1.5 text-xs font-medium transition",
                  active
                    ? "btn-primary"
                    : "text-ink hover:bg-mist/70",
                ].join(" ")}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="field-box rounded-xl px-3 py-3"
          >
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
              {tile.label}
            </p>
            <p className="mt-1 font-[family-name:var(--font-fraunces)] text-xl text-ink tabular-nums">
              {tile.value}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">{tile.hint}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
