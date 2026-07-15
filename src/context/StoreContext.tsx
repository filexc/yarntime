"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createId } from "@/lib/id";
import { applyProgressRules } from "@/lib/normalize";
import { projectsForPatternKey } from "@/lib/patternKey";
import {
  EMPTY_DATA,
  exportData,
  hydratePdfUrls,
  loadData,
  parseImport,
  removeProjectPdf,
  saveData,
  storeProjectPdf,
} from "@/lib/storage";
import { getSyncMode, isSupabaseConfigured } from "@/lib/supabase";
import { isBlobUrl } from "@/lib/pdfStore";
import type {
  ActiveTimer,
  AppData,
  Counter,
  Folder,
  ManualSessionInput,
  Project,
  ProjectInput,
  Session,
} from "@/lib/types";

type StoreContextValue = {
  ready: boolean;
  projects: Project[];
  sessions: Session[];
  folders: Folder[];
  activeTimers: Record<string, ActiveTimer>;
  syncMode: "local" | "supabase";
  supabaseReady: boolean;
  getProject: (id: string) => Project | undefined;
  getSessionsForProject: (projectId: string) => Session[];
  getTotalMsForProject: (projectId: string) => number;
  getFamilyProjects: (familyId: string) => Project[];
  getProjectsForPatternKey: (key: string) => Project[];
  createProject: (input: ProjectInput) => Promise<Project>;
  updateProject: (id: string, input: Partial<ProjectInput>) => Promise<void>;
  setProjectProgress: (id: string, progress: number) => void;
  deleteProject: (id: string) => void;
  createFolder: (name: string) => Folder;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => void;
  setPatternFolders: (patternKey: string, folderIds: string[]) => void;
  togglePatternInFolder: (patternKey: string, folderId: string) => void;
  addCounter: (projectId: string, name?: string) => Counter;
  renameCounter: (projectId: string, counterId: string, name: string) => void;
  setCounterValue: (projectId: string, counterId: string, value: number) => void;
  setCounterStep: (projectId: string, counterId: string, step: number) => void;
  adjustCounter: (projectId: string, counterId: string, delta: number) => void;
  deleteCounter: (projectId: string, counterId: string) => void;
  startTimer: (projectId: string) => void;
  pauseTimer: (projectId: string) => void;
  resumeTimer: (projectId: string) => void;
  stopTimer: (projectId: string, notes?: string) => Session | null;
  discardTimer: (projectId: string) => void;
  updateTimerNotes: (projectId: string, notes: string) => void;
  getLiveElapsedMs: (projectId: string, now?: number) => number;
  addManualSession: (
    projectId: string,
    input: ManualSessionInput,
  ) => Session | null;
  applySessionProgress: (
    sessionId: string,
    progressAfter: number,
    notes?: string,
  ) => void;
  deleteSession: (sessionId: string) => void;
  exportBackup: () => Promise<string>;
  importBackup: (raw: string) => Promise<void>;
  replaceAll: (data: AppData) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

function nowIso() {
  return new Date().toISOString();
}

/** Convert date-only (YYYY-MM-DD) to midday local ISO for stable calendar days */
function completedAtToIso(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0).toISOString();
  }
  return new Date(value).toISOString();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = loadData();
      const hydrated = await hydratePdfUrls({
        ...loaded,
        folders: loaded.folders ?? [],
      });
      if (!cancelled) {
        setData(hydrated);
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveData(data);
  }, [data, ready]);

  const commit = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => updater(prev));
  }, []);

  const getProject = useCallback(
    (id: string) => data.projects.find((p) => p.id === id),
    [data.projects],
  );

  const getSessionsForProject = useCallback(
    (projectId: string) =>
      data.sessions
        .filter((s) => s.projectId === projectId)
        .sort(
          (a, b) =>
            new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime(),
        ),
    [data.sessions],
  );

  const getTotalMsForProject = useCallback(
    (projectId: string) =>
      data.sessions
        .filter((s) => s.projectId === projectId)
        .reduce((sum, s) => sum + s.durationMs, 0),
    [data.sessions],
  );

  const getFamilyProjects = useCallback(
    (familyId: string) =>
      data.projects.filter((p) => p.patternFamilyId === familyId),
    [data.projects],
  );

  const getProjectsForPatternKey = useCallback(
    (key: string) => projectsForPatternKey(data.projects, key),
    [data.projects],
  );

  const createProject = useCallback(
    async (input: ProjectInput) => {
      const stamp = nowIso();
      const createdAt = input.startedAt
        ? completedAtToIso(input.startedAt) ?? stamp
        : stamp;
      const rules = applyProgressRules(
        input.progress,
        input.status,
        completedAtToIso(input.completedAt),
        stamp,
      );
      const id = createId();
      let patternPdfData: string | null = null;
      const patternPdfName: string | null = input.patternPdfName ?? null;

      if (input.patternPdfBlob && patternPdfName) {
        patternPdfData = await storeProjectPdf(
          id,
          patternPdfName,
          input.patternPdfBlob,
        );
      } else if (input.patternPdfData && patternPdfName) {
        patternPdfData = await storeProjectPdf(
          id,
          patternPdfName,
          input.patternPdfData,
        );
      }

      const project: Project = {
        id,
        name: input.name.trim(),
        craftType: input.craftType,
        status: rules.status,
        progress: rules.progress,
        completedAt: rules.completedAt,
        notes: input.notes.trim(),
        patternUrl: input.patternUrl?.trim() || null,
        patternPdfName,
        patternPdfData,
        patternFamilyId: input.patternFamilyId ?? null,
        counters: [],
        createdAt,
        updatedAt: stamp,
      };

      const sessions: Session[] = (input.sessions ?? [])
        .filter((s) => s.durationMs >= 1000)
        .map((s) => ({
          id: createId(),
          projectId: project.id,
          startedAt: s.startedAt,
          endedAt: s.endedAt,
          durationMs: s.durationMs,
          notes: s.notes.trim(),
          progressBefore: s.progressBefore ?? null,
          progressAfter: s.progressAfter ?? null,
        }));

      commit((prev) => ({
        ...prev,
        projects: [project, ...prev.projects],
        sessions: [...sessions, ...prev.sessions],
      }));
      return project;
    },
    [commit],
  );

  const updateProject = useCallback(
    async (id: string, input: Partial<ProjectInput>) => {
      let nextPdfUrl: string | null | undefined;
      let nextPdfName = input.patternPdfName;

      if (input.patternPdfBlob === null || input.patternPdfData === null) {
        const existing = data.projects.find((p) => p.id === id);
        if (existing?.patternPdfData && isBlobUrl(existing.patternPdfData)) {
          URL.revokeObjectURL(existing.patternPdfData);
        }
        await removeProjectPdf(id);
        nextPdfUrl = null;
        nextPdfName = null;
      } else if (input.patternPdfBlob && input.patternPdfName) {
        const existing = data.projects.find((p) => p.id === id);
        if (existing?.patternPdfData && isBlobUrl(existing.patternPdfData)) {
          URL.revokeObjectURL(existing.patternPdfData);
        }
        nextPdfUrl = await storeProjectPdf(
          id,
          input.patternPdfName,
          input.patternPdfBlob,
        );
        nextPdfName = input.patternPdfName;
      } else if (input.patternPdfData && input.patternPdfName) {
        const existing = data.projects.find((p) => p.id === id);
        if (existing?.patternPdfData && isBlobUrl(existing.patternPdfData)) {
          URL.revokeObjectURL(existing.patternPdfData);
        }
        nextPdfUrl = await storeProjectPdf(
          id,
          input.patternPdfName,
          input.patternPdfData,
        );
        nextPdfName = input.patternPdfName;
      }

      commit((prev) => {
        const nextFamilyId =
          input.patternFamilyId !== undefined
            ? input.patternFamilyId
            : undefined;
        const folders =
          nextFamilyId && nextFamilyId !== id
            ? prev.folders.map((f) => ({
                ...f,
                patternKeys: f.patternKeys.map((k) =>
                  k === id ? nextFamilyId : k,
                ),
              }))
            : prev.folders;

        return {
          ...prev,
          folders,
          projects: prev.projects.map((p) => {
            if (p.id !== id) return p;
            const nextStatus = input.status ?? p.status;
            const nextProgress =
              input.progress !== undefined ? input.progress : p.progress;
            const nextCompletedRaw =
              input.completedAt !== undefined
                ? completedAtToIso(input.completedAt)
                : p.completedAt;
            const rules = applyProgressRules(
              nextProgress,
              nextStatus,
              nextCompletedRaw,
              nowIso(),
            );
            return {
              ...p,
              ...(input.name !== undefined ? { name: input.name.trim() } : {}),
              ...(input.craftType !== undefined
                ? { craftType: input.craftType }
                : {}),
              ...(input.notes !== undefined
                ? { notes: input.notes.trim() }
                : {}),
              ...(input.patternUrl !== undefined
                ? { patternUrl: input.patternUrl?.trim() || null }
                : {}),
              ...(input.patternFamilyId !== undefined
                ? { patternFamilyId: input.patternFamilyId }
                : {}),
              ...(nextPdfName !== undefined
                ? { patternPdfName: nextPdfName }
                : {}),
              ...(nextPdfUrl !== undefined
                ? { patternPdfData: nextPdfUrl }
                : {}),
              ...(input.startedAt !== undefined
                ? {
                    createdAt:
                      completedAtToIso(input.startedAt) ?? p.createdAt,
                  }
                : {}),
              status: rules.status,
              progress: rules.progress,
              completedAt: rules.completedAt,
              updatedAt: nowIso(),
            };
          }),
        };
      });
    },
    [commit, data.projects],
  );

  const setProjectProgress = useCallback(
    (id: string, progress: number) => {
      void updateProject(id, { progress });
    },
    [updateProject],
  );

  const createFolder = useCallback(
    (name: string) => {
      const folder: Folder = {
        id: createId(),
        name: name.trim() || "Folder",
        patternKeys: [],
        createdAt: nowIso(),
      };
      commit((prev) => ({
        ...prev,
        folders: [...(prev.folders ?? []), folder],
      }));
      return folder;
    },
    [commit],
  );

  const renameFolder = useCallback(
    (id: string, name: string) => {
      commit((prev) => ({
        ...prev,
        folders: (prev.folders ?? []).map((f) =>
          f.id === id ? { ...f, name: name.trim() || f.name } : f,
        ),
      }));
    },
    [commit],
  );

  const deleteFolder = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        folders: (prev.folders ?? []).filter((f) => f.id !== id),
      }));
    },
    [commit],
  );

  const setPatternFolders = useCallback(
    (patternKeyValue: string, folderIds: string[]) => {
      const idSet = new Set(folderIds);
      commit((prev) => ({
        ...prev,
        folders: (prev.folders ?? []).map((f) => {
          const has = f.patternKeys.includes(patternKeyValue);
          const should = idSet.has(f.id);
          if (should && !has) {
            return { ...f, patternKeys: [...f.patternKeys, patternKeyValue] };
          }
          if (!should && has) {
            return {
              ...f,
              patternKeys: f.patternKeys.filter((k) => k !== patternKeyValue),
            };
          }
          return f;
        }),
      }));
    },
    [commit],
  );

  const togglePatternInFolder = useCallback(
    (patternKeyValue: string, folderId: string) => {
      commit((prev) => ({
        ...prev,
        folders: (prev.folders ?? []).map((f) => {
          if (f.id !== folderId) return f;
          const has = f.patternKeys.includes(patternKeyValue);
          return {
            ...f,
            patternKeys: has
              ? f.patternKeys.filter((k) => k !== patternKeyValue)
              : [...f.patternKeys, patternKeyValue],
          };
        }),
      }));
    },
    [commit],
  );

  const deleteProject = useCallback(
    (id: string) => {
      const existing = data.projects.find((p) => p.id === id);
      if (existing?.patternPdfData && isBlobUrl(existing.patternPdfData)) {
        URL.revokeObjectURL(existing.patternPdfData);
      }
      void removeProjectPdf(id);
      commit((prev) => {
        const restTimers = { ...prev.activeTimers };
        delete restTimers[id];
        return {
          ...prev,
          projects: prev.projects.filter((p) => p.id !== id),
          sessions: prev.sessions.filter((s) => s.projectId !== id),
          activeTimers: restTimers,
        };
      });
    },
    [commit, data.projects],
  );

  const addCounter = useCallback(
    (projectId: string, name = "Rows") => {
      const counter: Counter = {
        id: createId(),
        name,
        value: 0,
        step: 1,
      };
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: [...p.counters, counter],
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
      return counter;
    },
    [commit],
  );

  const renameCounter = useCallback(
    (projectId: string, counterId: string, name: string) => {
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: p.counters.map((c) =>
                  c.id === counterId
                    ? { ...c, name: name.trim() || c.name }
                    : c,
                ),
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
    },
    [commit],
  );

  const setCounterValue = useCallback(
    (projectId: string, counterId: string, value: number) => {
      const next = Number.isFinite(value) ? Math.round(value) : 0;
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: p.counters.map((c) =>
                  c.id === counterId ? { ...c, value: next } : c,
                ),
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
    },
    [commit],
  );

  const setCounterStep = useCallback(
    (projectId: string, counterId: string, step: number) => {
      const next = Math.min(10, Math.max(1, Math.round(step) || 1));
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: p.counters.map((c) =>
                  c.id === counterId ? { ...c, step: next } : c,
                ),
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
    },
    [commit],
  );

  const adjustCounter = useCallback(
    (projectId: string, counterId: string, delta: number) => {
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: p.counters.map((c) =>
                  c.id === counterId
                    ? { ...c, value: Math.round(c.value + delta) }
                    : c,
                ),
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
    },
    [commit],
  );

  const deleteCounter = useCallback(
    (projectId: string, counterId: string) => {
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                counters: p.counters.filter((c) => c.id !== counterId),
                updatedAt: nowIso(),
              }
            : p,
        ),
      }));
    },
    [commit],
  );

  const startTimer = useCallback(
    (projectId: string) => {
      commit((prev) => {
        const project = prev.projects.find((p) => p.id === projectId);
        if (
          !project ||
          project.status === "finished" ||
          project.progress >= 100
        ) {
          return prev;
        }
        const stamp = nowIso();
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId && p.status === "todo"
              ? { ...p, status: "active" as const, updatedAt: stamp }
              : p,
          ),
          activeTimers: {
            ...prev.activeTimers,
            [projectId]: {
              projectId,
              state: "running",
              segmentStartedAt: stamp,
              elapsedBeforeMs: 0,
              notes: prev.activeTimers[projectId]?.notes ?? "",
            },
          },
        };
      });
    },
    [commit],
  );

  const pauseTimer = useCallback(
    (projectId: string) => {
      commit((prev) => {
        const timer = prev.activeTimers[projectId];
        if (!timer || timer.state !== "running" || !timer.segmentStartedAt) {
          return prev;
        }
        const extra =
          Date.now() - new Date(timer.segmentStartedAt).getTime();
        return {
          ...prev,
          activeTimers: {
            ...prev.activeTimers,
            [projectId]: {
              ...timer,
              state: "paused",
              segmentStartedAt: null,
              elapsedBeforeMs: timer.elapsedBeforeMs + Math.max(0, extra),
            },
          },
        };
      });
    },
    [commit],
  );

  const resumeTimer = useCallback(
    (projectId: string) => {
      commit((prev) => {
        const project = prev.projects.find((p) => p.id === projectId);
        if (
          !project ||
          project.status === "finished" ||
          project.progress >= 100
        ) {
          return prev;
        }
        const timer = prev.activeTimers[projectId];
        if (!timer || timer.state !== "paused") return prev;
        return {
          ...prev,
          activeTimers: {
            ...prev.activeTimers,
            [projectId]: {
              ...timer,
              state: "running",
              segmentStartedAt: nowIso(),
            },
          },
        };
      });
    },
    [commit],
  );

  const updateTimerNotes = useCallback(
    (projectId: string, notes: string) => {
      commit((prev) => {
        const timer = prev.activeTimers[projectId];
        if (!timer) {
          return {
            ...prev,
            activeTimers: {
              ...prev.activeTimers,
              [projectId]: {
                projectId,
                state: "idle",
                segmentStartedAt: null,
                elapsedBeforeMs: 0,
                notes,
              },
            },
          };
        }
        return {
          ...prev,
          activeTimers: {
            ...prev.activeTimers,
            [projectId]: { ...timer, notes },
          },
        };
      });
    },
    [commit],
  );

  const getLiveElapsedMs = useCallback(
    (projectId: string, now = Date.now()) => {
      const timer = data.activeTimers[projectId];
      if (!timer) return 0;
      let total = timer.elapsedBeforeMs;
      if (timer.state === "running" && timer.segmentStartedAt) {
        total += Math.max(
          0,
          now - new Date(timer.segmentStartedAt).getTime(),
        );
      }
      return total;
    },
    [data.activeTimers],
  );

  const stopTimer = useCallback(
    (projectId: string, notes?: string): Session | null => {
      const prev = data;
      const timer = prev.activeTimers[projectId];
      if (!timer || timer.state === "idle") return null;

      let durationMs = timer.elapsedBeforeMs;
      if (timer.state === "running" && timer.segmentStartedAt) {
        durationMs += Math.max(
          0,
          Date.now() - new Date(timer.segmentStartedAt).getTime(),
        );
      }

      if (durationMs < 1000) {
        commit((p) => {
          if (!p.activeTimers[projectId]) return p;
          const restTimers = { ...p.activeTimers };
          delete restTimers[projectId];
          return { ...p, activeTimers: restTimers };
        });
        return null;
      }

      const endedAt = nowIso();
      const startedAt = new Date(Date.now() - durationMs).toISOString();
      const created: Session = {
        id: createId(),
        projectId,
        startedAt,
        endedAt,
        durationMs,
        notes: (notes ?? timer.notes).trim(),
        progressBefore: null,
        progressAfter: null,
      };

      commit((p) => {
        if (!p.activeTimers[projectId]) return p;
        const restTimers = { ...p.activeTimers };
        delete restTimers[projectId];
        return {
          ...p,
          sessions: [created, ...p.sessions],
          activeTimers: restTimers,
          projects: p.projects.map((proj) =>
            proj.id === projectId ? { ...proj, updatedAt: endedAt } : proj,
          ),
        };
      });
      return created;
    },
    [commit, data],
  );

  const discardTimer = useCallback(
    (projectId: string) => {
      commit((prev) => {
        if (!prev.activeTimers[projectId]) return prev;
        const restTimers = { ...prev.activeTimers };
        delete restTimers[projectId];
        return { ...prev, activeTimers: restTimers };
      });
    },
    [commit],
  );

  const addManualSession = useCallback(
    (projectId: string, input: ManualSessionInput) => {
      const started = new Date(input.startedAt).getTime();
      const ended = new Date(input.endedAt).getTime();
      if (!Number.isFinite(started) || !Number.isFinite(ended)) return null;
      if (ended <= started) return null;
      const durationMs = ended - started;
      if (durationMs < 1000) return null;

      const session: Session = {
        id: createId(),
        projectId,
        startedAt: new Date(started).toISOString(),
        endedAt: new Date(ended).toISOString(),
        durationMs,
        notes: input.notes.trim(),
        progressBefore: null,
        progressAfter: null,
      };

      commit((prev) => ({
        ...prev,
        sessions: [session, ...prev.sessions],
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, updatedAt: nowIso() } : p,
        ),
      }));
      return session;
    },
    [commit],
  );

  const applySessionProgress = useCallback(
    (sessionId: string, progressAfter: number, notes?: string) => {
      commit((prev) => {
        const session = prev.sessions.find((s) => s.id === sessionId);
        if (!session) return prev;
        const project = prev.projects.find((p) => p.id === session.projectId);
        if (!project) return prev;

        const progressBefore = project.progress;
        const rules = applyProgressRules(
          progressAfter,
          project.status,
          project.completedAt,
          nowIso(),
        );

        return {
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  progressBefore,
                  progressAfter: rules.progress,
                  ...(notes !== undefined ? { notes: notes.trim() } : {}),
                }
              : s,
          ),
          projects: prev.projects.map((p) =>
            p.id === session.projectId
              ? {
                  ...p,
                  progress: rules.progress,
                  status: rules.status,
                  completedAt: rules.completedAt,
                  updatedAt: nowIso(),
                }
              : p,
          ),
        };
      });
    },
    [commit],
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      commit((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
      }));
    },
    [commit],
  );

  const exportBackup = useCallback(async () => exportData(data), [data]);

  const importBackup = useCallback(async (raw: string) => {
    const imported = await parseImport(raw);
    setData(imported);
  }, []);

  const replaceAll = useCallback((next: AppData) => {
    setData(next);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      ready,
      projects: data.projects,
      sessions: data.sessions,
      folders: data.folders ?? [],
      activeTimers: data.activeTimers,
      syncMode: getSyncMode(),
      supabaseReady: isSupabaseConfigured(),
      getProject,
      getSessionsForProject,
      getTotalMsForProject,
      getFamilyProjects,
      getProjectsForPatternKey,
      createProject,
      updateProject,
      setProjectProgress,
      deleteProject,
      createFolder,
      renameFolder,
      deleteFolder,
      setPatternFolders,
      togglePatternInFolder,
      addCounter,
      renameCounter,
      setCounterValue,
      setCounterStep,
      adjustCounter,
      deleteCounter,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      discardTimer,
      updateTimerNotes,
      getLiveElapsedMs,
      addManualSession,
      applySessionProgress,
      deleteSession,
      exportBackup,
      importBackup,
      replaceAll,
    }),
    [
      ready,
      data.projects,
      data.sessions,
      data.folders,
      data.activeTimers,
      getProject,
      getSessionsForProject,
      getTotalMsForProject,
      getFamilyProjects,
      getProjectsForPatternKey,
      createProject,
      updateProject,
      setProjectProgress,
      deleteProject,
      createFolder,
      renameFolder,
      deleteFolder,
      setPatternFolders,
      togglePatternInFolder,
      addCounter,
      renameCounter,
      setCounterValue,
      setCounterStep,
      adjustCounter,
      deleteCounter,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      discardTimer,
      updateTimerNotes,
      getLiveElapsedMs,
      addManualSession,
      applySessionProgress,
      deleteSession,
      exportBackup,
      importBackup,
      replaceAll,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
