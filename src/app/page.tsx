"use client";

import Link from "next/link";
import { PatternFamilyCard } from "@/components/PatternFamilyCard";
import { ProjectCard } from "@/components/ProjectCard";
import { useStore } from "@/context/StoreContext";
import type { Project } from "@/lib/types";

function sortByCompletion(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const aDone = a.completedAt ? new Date(a.completedAt).getTime() : null;
    const bDone = b.completedAt ? new Date(b.completedAt).getTime() : null;

    if (aDone === null && bDone === null) {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
    if (aDone === null) return -1;
    if (bDone === null) return 1;
    return bDone - aDone;
  });
}

function groupSortTime(projects: Project[]): { unfinished: boolean; time: number } {
  const open = projects.filter((p) => !p.completedAt);
  if (open.length > 0) {
    return {
      unfinished: true,
      time: Math.max(...open.map((p) => new Date(p.updatedAt).getTime())),
    };
  }
  return {
    unfinished: false,
    time: Math.max(
      ...projects.map((p) =>
        p.completedAt ? new Date(p.completedAt).getTime() : 0,
      ),
    ),
  };
}

type HomeItem =
  | { kind: "solo"; project: Project }
  | { kind: "family"; familyId: string; projects: Project[] };

function buildHomeItems(projects: Project[]): HomeItem[] {
  const byFamily = new Map<string, Project[]>();
  const solos: Project[] = [];

  for (const project of projects) {
    if (!project.patternFamilyId) {
      solos.push(project);
      continue;
    }
    const list = byFamily.get(project.patternFamilyId) ?? [];
    list.push(project);
    byFamily.set(project.patternFamilyId, list);
  }

  const items: HomeItem[] = solos.map((project) => ({
    kind: "solo",
    project,
  }));

  for (const [familyId, members] of byFamily) {
    if (members.length < 2) {
      items.push({ kind: "solo", project: members[0]! });
      continue;
    }
    items.push({
      kind: "family",
      familyId,
      projects: sortByCompletion(members),
    });
  }

  return items.sort((a, b) => {
    const aProjects = a.kind === "solo" ? [a.project] : a.projects;
    const bProjects = b.kind === "solo" ? [b.project] : b.projects;
    const aKey = groupSortTime(aProjects);
    const bKey = groupSortTime(bProjects);
    if (aKey.unfinished !== bKey.unfinished) {
      return aKey.unfinished ? -1 : 1;
    }
    return bKey.time - aKey.time;
  });
}

export default function HomePage() {
  const { ready, projects, getTotalMsForProject, activeTimers } = useStore();

  if (!ready) {
    return (
      <p className="animate-fade-up text-sm text-muted">Loading your yarn bag…</p>
    );
  }

  const items = buildHomeItems(projects);
  const totalMsById: Record<string, number> = {};
  for (const project of projects) {
    totalMsById[project.id] = getTotalMsForProject(project.id);
  }
  const timingIds = new Set(
    Object.entries(activeTimers)
      .filter(([, t]) => t.state === "running" || t.state === "paused")
      .map(([id]) => id),
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="sr-only">Projects</h1>
          <p className="text-sm text-muted">
            {projects.length === 0
              ? "Start your first project"
              : `${projects.length} project${projects.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <Link
          href="/projects/new"
          className="btn-primary rounded-xl px-4 py-2.5 text-sm font-medium"
        >
          New project
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="animate-fade-up-delay-1 rounded-2xl border border-dashed border-sage/35 bg-white/35 px-6 py-16 text-center">
          <p className="font-[family-name:var(--font-fraunces)] text-2xl text-ink">
            Empty hooks, open time
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Create a project to start the stopwatch, log sessions, and tuck your
            pattern nearby.
          </p>
          <Link
            href="/projects/new"
            className="btn-primary mt-6 inline-flex rounded-xl px-5 py-2.5 text-sm font-medium"
          >
            Create project
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) =>
            item.kind === "family" ? (
              <li key={item.familyId}>
                <PatternFamilyCard
                  projects={item.projects}
                  totalMsById={totalMsById}
                  timingIds={timingIds}
                  index={index}
                />
              </li>
            ) : (
              <li key={item.project.id}>
                <ProjectCard
                  project={item.project}
                  totalMs={totalMsById[item.project.id] ?? 0}
                  isTiming={timingIds.has(item.project.id)}
                  index={index}
                />
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
