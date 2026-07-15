export type CraftType = "crochet" | "knitting";
export type ProjectStatus = "active" | "paused" | "todo" | "finished";
export type TrendsRange = "all" | "30d" | "7d";
export type ThemeMode = "light" | "dark";

export interface Counter {
  id: string;
  name: string;
  value: number;
  /** +/- button step size, 1–10 */
  step: number;
}

export interface Folder {
  id: string;
  name: string;
  /** Pattern keys: patternFamilyId, or solo project id */
  patternKeys: string[];
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  craftType: CraftType;
  status: ProjectStatus;
  /** 0–100; reaches 100 → finished */
  progress: number;
  /** When the project was completed (for backfill + calendar checks) */
  completedAt: string | null;
  notes: string;
  patternUrl: string | null;
  patternPdfName: string | null;
  /** Base64 data URL in local mode; public Storage URL when using Supabase */
  patternPdfData: string | null;
  /**
   * Shared id for projects made from the same pattern (“Make again”).
   * Lets the home screen group every make and its timers together.
   */
  patternFamilyId: string | null;
  counters: Counter[];
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  projectId: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  notes: string;
  /** Project progress % before this session updated it */
  progressBefore: number | null;
  /** Project progress % set when this session ended (linked update) */
  progressAfter: number | null;
}

export type TimerState = "idle" | "running" | "paused";

export interface ActiveTimer {
  projectId: string;
  state: TimerState;
  /** Wall-clock when the current running segment started */
  segmentStartedAt: string | null;
  /** Accumulated ms from prior segments in this session */
  elapsedBeforeMs: number;
  notes: string;
}

export interface AppData {
  version: 1;
  projects: Project[];
  sessions: Session[];
  activeTimers: Record<string, ActiveTimer>;
  folders: Folder[];
  exportedAt?: string;
}

/** Draft session attached when creating/backfilling a project */
export type SessionInput = {
  startedAt: string;
  endedAt: string;
  durationMs: number;
  notes: string;
  progressBefore?: number | null;
  progressAfter?: number | null;
};

export type ProjectInput = {
  name: string;
  craftType: CraftType;
  status: ProjectStatus;
  progress: number;
  /** ISO date or datetime; used when finishing / backfilling */
  completedAt: string | null;
  /** Optional start date for backfill (sets createdAt) */
  startedAt: string | null;
  notes: string;
  patternUrl: string | null;
  patternPdfName?: string | null;
  /** Display URL (blob: or legacy data:); not required on create */
  patternPdfData?: string | null;
  /** Raw PDF file/blob to store in IndexedDB */
  patternPdfBlob?: Blob | null;
  /** Link this project into a pattern family (Make again) */
  patternFamilyId?: string | null;
  /** Optional sessions to create with the project (backfill) */
  sessions?: SessionInput[];
};

export type ManualSessionInput = {
  startedAt: string;
  endedAt: string;
  notes: string;
};
