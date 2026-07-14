"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { localDateKey, monthLabel } from "@/lib/format";
import type { Project, Session } from "@/lib/types";

type DayInfo = {
  key: string;
  date: Date;
  inMonth: boolean;
  projectIds: string[];
  completedProjectIds: string[];
};

type Props = {
  projects: Project[];
  sessions: Session[];
};

function buildMonthDays(
  year: number,
  monthIndex: number,
  sessions: Session[],
  projects: Project[],
): DayInfo[] {
  const first = new Date(year, monthIndex, 1);
  const startPad = first.getDay(); // Sun=0
  const gridStart = new Date(year, monthIndex, 1 - startPad);

  const byDay = new Map<string, Set<string>>();
  for (const s of sessions) {
    const key = localDateKey(s.endedAt);
    if (!byDay.has(key)) byDay.set(key, new Set());
    byDay.get(key)!.add(s.projectId);
  }

  const completedByDay = new Map<string, Set<string>>();
  for (const p of projects) {
    if (!p.completedAt) continue;
    const key = localDateKey(p.completedAt);
    if (!completedByDay.has(key)) completedByDay.set(key, new Set());
    completedByDay.get(key)!.add(p.id);
  }

  const cells: DayInfo[] = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    const key = localDateKey(date);
    cells.push({
      key,
      date,
      inMonth: date.getMonth() === monthIndex,
      projectIds: [...(byDay.get(key) ?? [])],
      completedProjectIds: [...(completedByDay.get(key) ?? [])],
    });
  }
  return cells;
}

export function ActivityCalendar({ projects, sessions }: Props) {
  const today = new Date();
  const [cursor, setCursor] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });
  const [selectedKey, setSelectedKey] = useState(localDateKey(today));

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects],
  );

  const days = useMemo(
    () => buildMonthDays(cursor.year, cursor.month, sessions, projects),
    [cursor.year, cursor.month, sessions, projects],
  );

  const selected = days.find((d) => d.key === selectedKey) ?? null;
  const todayKey = localDateKey(today);

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  return (
    <section className="stitch-card animate-fade-up rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Calendar
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="btn-secondary rounded-lg px-2.5 py-1.5 text-sm"
            aria-label="Previous month"
          >
            ‹
          </button>
          <p className="min-w-[9.5rem] text-center text-sm font-medium text-moss">
            {monthLabel(cursor.year, cursor.month)}
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="btn-secondary rounded-lg px-2.5 py-1.5 text-sm"
            aria-label="Next month"
          >
            ›
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const hasWork = day.projectIds.length > 0;
          const hasComplete = day.completedProjectIds.length > 0;
          const isSelected = day.key === selectedKey;
          const isToday = day.key === todayKey;

          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setSelectedKey(day.key)}
              className={[
                "relative aspect-square rounded-xl p-1 text-left transition",
                day.inMonth ? "bg-white/55" : "bg-transparent opacity-40",
                isSelected ? "ring-2 ring-sage-deep/70" : "hover:bg-mist/60",
                isToday && !isSelected ? "ring-1 ring-sage/40" : "",
              ].join(" ")}
              aria-label={`${day.key}${hasComplete ? ", project completed" : ""}`}
            >
              {hasComplete && (
                <span
                  className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-sage-deep text-[9px] leading-none text-cream"
                  title="Project completed"
                >
                  ✓
                </span>
              )}
              <span
                className={`text-xs tabular-nums ${day.inMonth ? "text-ink" : "text-muted"}`}
              >
                {day.date.getDate()}
              </span>
              {hasWork && (
                <span className="mt-0.5 flex flex-wrap gap-0.5">
                  {day.projectIds.slice(0, 3).map((id) => (
                    <span
                      key={id}
                      className="h-1.5 w-1.5 rounded-full bg-sage"
                      title={projectMap.get(id)?.name}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-sage/15 bg-white/45 px-3 py-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {selected
            ? selected.date.toLocaleDateString(undefined, {
                weekday: "long",
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Select a day"}
        </p>
        {!selected ||
        (selected.projectIds.length === 0 &&
          selected.completedProjectIds.length === 0) ? (
          <p className="mt-2 text-sm text-muted">No activity this day.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {[
              ...new Set([
                ...selected.projectIds,
                ...selected.completedProjectIds,
              ]),
            ].map((id) => {
              const project = projectMap.get(id);
              if (!project) return null;
              const worked = selected.projectIds.includes(id);
              const completed = selected.completedProjectIds.includes(id);
              return (
                <li key={id}>
                  <Link
                    href={`/projects/${id}`}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-moss hover:bg-mist/50"
                  >
                    <span className="truncate font-medium">{project.name}</span>
                    <span className="shrink-0 text-xs text-muted">
                      {worked && completed
                        ? "Worked · Done ✓"
                        : completed
                          ? "Completed ✓"
                          : "Worked"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
