import type { Project } from "./types";

/** Stable key for a pattern hub: family id, or the solo project id. */
export function patternKey(project: Project): string {
  return project.patternFamilyId ?? project.id;
}

export function projectsForPatternKey(
  projects: Project[],
  key: string,
): Project[] {
  return projects.filter(
    (p) => p.patternFamilyId === key || (!p.patternFamilyId && p.id === key),
  );
}

export function isProjectFinished(project: Project): boolean {
  return project.status === "finished" || project.progress >= 100;
}

/** Stashed for storage — not actively working, not finished. */
export function isProjectTodo(project: Project): boolean {
  return project.status === "todo" && !isProjectFinished(project);
}

/** Active or paused makes that belong in the In progress list. */
export function isProjectInProgress(project: Project): boolean {
  return (
    !isProjectFinished(project) &&
    (project.status === "active" || project.status === "paused")
  );
}
