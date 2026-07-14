import type { Project } from "./types";

/** Oldest created = Make 1 */
export function sortMakesByOrder(projects: Project[]): Project[] {
  return [...projects].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function makeNumbersById(
  projects: Project[],
): Map<string, number> {
  const map = new Map<string, number>();
  sortMakesByOrder(projects).forEach((p, i) => {
    map.set(p.id, i + 1);
  });
  return map;
}

export function makeNumberFor(
  project: Project,
  family: Project[],
): number {
  return makeNumbersById(family).get(project.id) ?? family.length;
}

export function nextMakeNumber(family: Project[]): number {
  return family.length + 1;
}

/** Strip trailing “make N” suffixes so the family title stays clean */
export function basePatternName(name: string): string {
  const cleaned = name
    .replace(/\s*[·•\-–—]\s*make\s*\d+\s*$/i, "")
    .replace(/\s*\(make\s*\d+\)\s*$/i, "")
    .trim();
  return cleaned || name;
}

export function makeDisplayName(baseName: string, makeNumber: number): string {
  const base = basePatternName(baseName);
  return `${base} · make ${makeNumber}`;
}
