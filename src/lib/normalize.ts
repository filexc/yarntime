import type { Counter, Folder, Project, ProjectStatus, Session } from "./types";

function clampProgress(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

function optionalProgress(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  return clampProgress(value);
}

function clampStep(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(10, Math.max(1, Math.round(n)));
}

function normalizeCounters(raw: unknown): Counter[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
    .map((c) => ({
      id: String(c.id ?? ""),
      name: String(c.name ?? "Counter"),
      value: Number.isFinite(Number(c.value)) ? Math.round(Number(c.value)) : 0,
      step: clampStep(c.step),
    }))
    .filter((c) => c.id);
}

function normalizeFolders(raw: unknown): Folder[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f): f is Record<string, unknown> => !!f && typeof f === "object")
    .map((f) => ({
      id: String(f.id ?? ""),
      name: String(f.name ?? "Folder").trim() || "Folder",
      patternKeys: Array.isArray(f.patternKeys)
        ? f.patternKeys.map((k) => String(k)).filter(Boolean)
        : [],
      createdAt:
        typeof f.createdAt === "string"
          ? f.createdAt
          : new Date().toISOString(),
    }))
    .filter((f) => f.id);
}

export function normalizeFolderList(raw: unknown): Folder[] {
  return normalizeFolders(raw);
}

/** Fill defaults for projects saved before progress/counters existed. */
function normalizeStatus(raw: unknown): ProjectStatus {
  if (raw === "paused" || raw === "finished" || raw === "todo") return raw;
  return "active";
}

export function normalizeProject(raw: Partial<Project> & { id: string }): Project {
  const progress = clampProgress(raw.progress);
  let status: ProjectStatus = normalizeStatus(raw.status);
  let completedAt = raw.completedAt ?? null;

  if (progress >= 100) {
    status = "finished";
    if (!completedAt) {
      completedAt = raw.updatedAt ?? raw.createdAt ?? new Date().toISOString();
    }
  } else if (status === "finished" && !completedAt) {
    completedAt = raw.updatedAt ?? raw.createdAt ?? new Date().toISOString();
  } else if (status !== "finished") {
    completedAt = null;
  }

  return {
    id: raw.id,
    name: raw.name ?? "Untitled",
    craftType: raw.craftType === "knitting" ? "knitting" : "crochet",
    status,
    progress: status === "finished" ? 100 : progress,
    completedAt: status === "finished" ? completedAt : null,
    notes: raw.notes ?? "",
    patternUrl: raw.patternUrl ?? null,
    patternPdfName: raw.patternPdfName ?? null,
    patternPdfData: raw.patternPdfData ?? null,
    patternFamilyId:
      typeof raw.patternFamilyId === "string" && raw.patternFamilyId
        ? raw.patternFamilyId
        : null,
    counters: normalizeCounters(raw.counters),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
  };
}

export function normalizeSession(
  raw: Partial<Session> & { id: string; projectId: string },
): Session {
  return {
    id: raw.id,
    projectId: raw.projectId,
    startedAt: raw.startedAt ?? new Date().toISOString(),
    endedAt: raw.endedAt ?? raw.startedAt ?? new Date().toISOString(),
    durationMs: Number.isFinite(Number(raw.durationMs))
      ? Math.max(0, Math.round(Number(raw.durationMs)))
      : 0,
    notes: raw.notes ?? "",
    progressBefore: optionalProgress(raw.progressBefore),
    progressAfter: optionalProgress(raw.progressAfter),
  };
}

export function applyProgressRules(
  progress: number,
  status: ProjectStatus,
  completedAt: string | null,
  fallbackCompletedAt?: string | null,
): Pick<Project, "progress" | "status" | "completedAt"> {
  const nextProgress = clampProgress(progress);
  if (nextProgress >= 100 || status === "finished") {
    return {
      progress: 100,
      status: "finished",
      completedAt:
        completedAt ||
        fallbackCompletedAt ||
        new Date().toISOString(),
    };
  }
  return {
    progress: nextProgress,
    status,
    completedAt: null,
  };
}

/** Local calendar date key YYYY-MM-DD */
export function localDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
