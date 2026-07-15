import { localDateKey, startOfLocalDay, addDays } from "./normalize";
import { rangeCutoff, sessionsInRange } from "./format";
import type { Session, TrendsRange } from "./types";

/** Distinct local calendar days that have at least one session. */
export function activeSessionDays(sessions: Session[]): Set<string> {
  const days = new Set<string>();
  for (const s of sessions) {
    if (s.durationMs < 1000) continue;
    days.add(localDateKey(s.endedAt));
  }
  return days;
}

/**
 * Current streak: consecutive days ending today (or yesterday if nothing today yet)
 * with at least one logged session.
 */
export function currentStreak(sessions: Session[], now = new Date()): number {
  const days = activeSessionDays(sessions);
  if (days.size === 0) return 0;

  const today = localDateKey(now);
  const yesterday = localDateKey(addDays(now, -1));

  let cursor = startOfLocalDay(now);
  if (!days.has(today)) {
    if (!days.has(yesterday)) return 0;
    cursor = startOfLocalDay(addDays(now, -1));
  }

  let streak = 0;
  while (days.has(localDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive session days in the given range. */
export function longestStreak(
  sessions: Session[],
  range: TrendsRange = "all",
  now = new Date(),
): number {
  const scoped = sessionsInRange(sessions, range, now);
  const days = [...activeSessionDays(scoped)].sort();
  if (days.length === 0) return 0;

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]! + "T12:00:00");
    const cur = new Date(days[i]! + "T12:00:00");
    const diff =
      (startOfLocalDay(cur).getTime() - startOfLocalDay(prev).getTime()) /
      86400000;
    if (diff === 1) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }
  return best;
}

/** Average crafting time per calendar day that has activity (or per day in range). */
export function averageMsPerDay(
  sessions: Session[],
  range: TrendsRange,
  now = new Date(),
): number {
  const scoped = sessionsInRange(sessions, range, now);
  const total = scoped.reduce((sum, s) => sum + s.durationMs, 0);
  if (total === 0) return 0;

  const cutoff = rangeCutoff(range, now);
  if (!cutoff) {
    const days = activeSessionDays(scoped).size;
    return days > 0 ? total / days : 0;
  }

  const dayCount =
    Math.round(
      (startOfLocalDay(now).getTime() - cutoff.getTime()) / 86400000,
    ) + 1;
  return dayCount > 0 ? total / dayCount : 0;
}
