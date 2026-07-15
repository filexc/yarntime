import { normalizeFolderList, normalizeProject, normalizeSession } from "./normalize";
import {
  blobToDataUrl,
  dataUrlToBlob,
  deletePdf,
  getPdf,
  isBlobUrl,
  isInlinePdfData,
  isPdfSentinel,
  PDF_IDB_SENTINEL,
  putPdf,
} from "./pdfStore";
import type { AppData, Project, Session } from "./types";

export const STORAGE_KEY = "yarntime-data-v1";

export const EMPTY_DATA: AppData = {
  version: 1,
  projects: [],
  sessions: [],
  activeTimers: {},
  folders: [],
};

/** Soft limit for PDF files in IndexedDB (~40MB) */
export const MAX_LOCAL_PDF_BYTES = 40 * 1024 * 1024;

function normalizeAppData(parsed: Partial<AppData>): AppData {
  const projects = Array.isArray(parsed.projects)
    ? parsed.projects
        .filter((p): p is Project => !!p && typeof p === "object" && "id" in p)
        .map((p) => normalizeProject(p))
    : [];

  const sessions: Session[] = Array.isArray(parsed.sessions)
    ? parsed.sessions
        .filter(
          (s): s is Session =>
            !!s &&
            typeof s === "object" &&
            typeof (s as Session).id === "string" &&
            typeof (s as Session).projectId === "string",
        )
        .map((s) => normalizeSession(s))
    : [];

  return {
    version: 1,
    projects,
    sessions,
    activeTimers:
      parsed.activeTimers && typeof parsed.activeTimers === "object"
        ? parsed.activeTimers
        : {},
    folders: normalizeFolderList(parsed.folders),
    ...(parsed.exportedAt ? { exportedAt: parsed.exportedAt } : {}),
  };
}

/** Strip blob/data URLs so localStorage stays small; keep IDB sentinel when a PDF exists. */
export function persistableData(data: AppData): AppData {
  return {
    ...data,
    projects: data.projects.map((p) => {
      const hasPdf =
        !!p.patternPdfName ||
        isPdfSentinel(p.patternPdfData) ||
        isInlinePdfData(p.patternPdfData) ||
        isBlobUrl(p.patternPdfData);
      return {
        ...p,
        patternPdfData: hasPdf ? PDF_IDB_SENTINEL : null,
      };
    }),
  };
}

export function loadData(): AppData {
  if (typeof window === "undefined") return EMPTY_DATA;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as AppData;
    if (parsed?.version !== 1 || !Array.isArray(parsed.projects)) {
      return EMPTY_DATA;
    }
    return normalizeAppData(parsed);
  } catch {
    return EMPTY_DATA;
  }
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persistableData(data)));
}

/**
 * Hydrate PDF display URLs from IndexedDB.
 * Migrates any legacy inline base64 PDFs out of project records into IDB.
 */
export async function hydratePdfUrls(data: AppData): Promise<AppData> {
  const projects: Project[] = [];

  for (const project of data.projects) {
    try {
      if (isInlinePdfData(project.patternPdfData)) {
        const blob = dataUrlToBlob(project.patternPdfData!);
        await putPdf(
          project.id,
          project.patternPdfName ?? "pattern.pdf",
          blob,
        );
        const url = URL.createObjectURL(blob);
        projects.push({
          ...project,
          patternPdfData: url,
        });
        continue;
      }

      if (
        isPdfSentinel(project.patternPdfData) ||
        (!!project.patternPdfName && !project.patternPdfData)
      ) {
        const record = await getPdf(project.id);
        if (record) {
          projects.push({
            ...project,
            patternPdfName: project.patternPdfName ?? record.name,
            patternPdfData: URL.createObjectURL(record.blob),
          });
        } else {
          projects.push({
            ...project,
            patternPdfData: null,
            patternPdfName: null,
          });
        }
        continue;
      }

      projects.push(project);
    } catch {
      projects.push({
        ...project,
        patternPdfData: isBlobUrl(project.patternPdfData)
          ? project.patternPdfData
          : null,
      });
    }
  }

  return { ...data, projects };
}

/** Persist a PDF blob for a project and return an object URL for display. */
export async function storeProjectPdf(
  projectId: string,
  name: string,
  source: Blob | string,
): Promise<string> {
  const blob =
    typeof source === "string" ? dataUrlToBlob(source) : source;
  await putPdf(projectId, name, blob);
  return URL.createObjectURL(blob);
}

export async function removeProjectPdf(projectId: string): Promise<void> {
  await deletePdf(projectId);
}

/** Build export JSON including PDF bytes (as data URLs) for portability. */
export async function exportData(data: AppData): Promise<string> {
  const projects = [];
  for (const p of data.projects) {
    let patternPdfData: string | null = null;
    if (
      isInlinePdfData(p.patternPdfData) ||
      (p.patternPdfData && p.patternPdfData.startsWith("data:"))
    ) {
      patternPdfData = p.patternPdfData;
    } else if (
      isPdfSentinel(p.patternPdfData) ||
      isBlobUrl(p.patternPdfData) ||
      p.patternPdfName
    ) {
      const record = await getPdf(p.id);
      if (record) {
        patternPdfData = await blobToDataUrl(record.blob);
      }
    }

    projects.push({
      ...p,
      patternPdfData,
    });
  }

  return JSON.stringify(
    {
      ...data,
      projects,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

/** Parse backup and write any embedded PDFs into IndexedDB. */
export async function parseImport(raw: string): Promise<AppData> {
  const parsed = JSON.parse(raw) as AppData;
  if (parsed?.version !== 1 || !Array.isArray(parsed.projects)) {
    throw new Error("Invalid YarnTime backup file.");
  }
  const normalized = normalizeAppData(parsed);
  const projects: Project[] = [];

  for (const project of normalized.projects) {
    if (isInlinePdfData(project.patternPdfData)) {
      const blob = dataUrlToBlob(project.patternPdfData!);
      await putPdf(
        project.id,
        project.patternPdfName ?? "pattern.pdf",
        blob,
      );
      projects.push({
        ...project,
        patternPdfData: URL.createObjectURL(blob),
      });
    } else {
      projects.push({
        ...project,
        patternPdfData: isBlobUrl(project.patternPdfData)
          ? project.patternPdfData
          : null,
      });
    }
  }

  return { ...normalized, projects };
}
