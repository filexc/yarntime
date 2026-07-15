import type { Session, TrendsRange } from "./types";
import { addDays, localDateKey, startOfLocalDay } from "./normalize";

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatDurationLong(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function craftLabel(craft: "crochet" | "knitting"): string {
  return craft === "crochet" ? "Crochet" : "Knitting";
}

export function statusLabel(
  status: "active" | "paused" | "todo" | "finished",
): string {
  switch (status) {
    case "active":
      return "Active";
    case "paused":
      return "Paused";
    case "todo":
      return "To do";
    case "finished":
      return "Finished";
  }
}

export function rangeCutoff(range: TrendsRange, now = new Date()): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : 30;
  return startOfLocalDay(addDays(now, -(days - 1)));
}

export function sessionsInRange(
  sessions: Session[],
  range: TrendsRange,
  now = new Date(),
): Session[] {
  const cutoff = rangeCutoff(range, now);
  if (!cutoff) return sessions;
  const cutoffMs = cutoff.getTime();
  return sessions.filter((s) => new Date(s.endedAt).getTime() >= cutoffMs);
}

export function monthLabel(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export { localDateKey };
