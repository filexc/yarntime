import type { Folder, Project } from "./types";
import { basePatternName, sortMakesByOrder } from "./patternFamily";
import { patternKey } from "./patternKey";

export const ALL_FOLDER_ID = "all";
export const UNSORTED_FOLDER_ID = "unsorted";

export type PatternSummary = {
  key: string;
  title: string;
  craft: Project["craftType"];
  count: number;
};

export function listPatternSummaries(projects: Project[]): PatternSummary[] {
  const map = new Map<string, Project[]>();
  for (const p of projects) {
    const key = patternKey(p);
    const list = map.get(key) ?? [];
    list.push(p);
    map.set(key, list);
  }
  return [...map.entries()]
    .map(([key, makes]) => {
      const ordered = sortMakesByOrder(makes);
      return {
        key,
        title: basePatternName(ordered[0]?.name ?? "Pattern"),
        craft: ordered[0]?.craftType ?? "crochet",
        count: ordered.length,
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function patternsInAnyUserFolder(
  folders: Folder[],
): Set<string> {
  const keys = new Set<string>();
  for (const f of folders) {
    for (const k of f.patternKeys) keys.add(k);
  }
  return keys;
}

export function patternsForFolderView(
  projects: Project[],
  folders: Folder[],
  folderId: string,
): PatternSummary[] {
  const all = listPatternSummaries(projects);
  if (folderId === ALL_FOLDER_ID) return all;

  if (folderId === UNSORTED_FOLDER_ID) {
    const assigned = patternsInAnyUserFolder(folders);
    return all.filter((p) => !assigned.has(p.key));
  }

  const folder = folders.find((f) => f.id === folderId);
  if (!folder) return [];
  const want = new Set(folder.patternKeys);
  return all.filter((p) => want.has(p.key));
}

export function isSystemFolderId(id: string): boolean {
  return id === ALL_FOLDER_ID || id === UNSORTED_FOLDER_ID;
}
