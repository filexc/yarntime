"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { InProgressMakeCard } from "@/components/InProgressMakeCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useStore } from "@/context/StoreContext";
import {
  ALL_FOLDER_ID,
  UNSORTED_FOLDER_ID,
  patternsInAnyUserFolder,
} from "@/lib/folders";
import { craftLabel, formatDate } from "@/lib/format";
import {
  basePatternName,
  makeNumbersById,
  sortMakesByOrder,
} from "@/lib/patternFamily";
import {
  isProjectFinished,
  isProjectInProgress,
  isProjectTodo,
  patternKey,
} from "@/lib/patternKey";
import { currentStreak } from "@/lib/streak";
import type { Project } from "@/lib/types";

type PatternGroup = {
  key: string;
  title: string;
  craftType: Project["craftType"];
  makes: Project[];
};

function buildPatternGroups(projects: Project[]): PatternGroup[] {
  const map = new Map<string, Project[]>();
  for (const p of projects) {
    const key = patternKey(p);
    const list = map.get(key) ?? [];
    list.push(p);
    map.set(key, list);
  }

  return [...map.entries()].map(([key, makes]) => {
    const ordered = sortMakesByOrder(makes);
    return {
      key,
      title: basePatternName(ordered[0]?.name ?? "Pattern"),
      craftType: ordered[0]?.craftType ?? "crochet",
      makes: ordered,
    };
  });
}

function StreakFlameIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 2c.4 2.4-.4 4.2-1.6 5.6C9 9.2 8 10.6 8 13a4 4 0 0 0 8 0c0-1.5-.4-2.7-1.1-3.7.8 1.8.6 3.2-.2 4.2-.7.9-1.9 1.4-3.1 1.2 2.2.8 4.4-.4 4.4-3.2 0-3.4-2.2-5.6-3.9-7.8C11.5 3.1 11.7 2.4 12 2Z" />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { ready, projects, sessions, folders, createFolder } = useStore();
  const [folderName, setFolderName] = useState("");
  const [addingFolder, setAddingFolder] = useState(false);

  const groups = useMemo(() => buildPatternGroups(projects), [projects]);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);
  const unsortedCount = useMemo(() => {
    const assigned = patternsInAnyUserFolder(folders);
    return groups.filter((g) => !assigned.has(g.key)).length;
  }, [folders, groups]);

  const inProgressMakes = useMemo(
    () =>
      projects
        .filter(isProjectInProgress)
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
    [projects],
  );

  const todoMakes = useMemo(
    () =>
      projects
        .filter(isProjectTodo)
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
    [projects],
  );

  const completedMakes = useMemo(
    () =>
      projects
        .filter(isProjectFinished)
        .sort((a, b) => {
          const aT = a.completedAt ? new Date(a.completedAt).getTime() : 0;
          const bT = b.completedAt ? new Date(b.completedAt).getTime() : 0;
          return bT - aT;
        }),
    [projects],
  );

  if (!ready) {
    return (
      <p className="animate-fade-up text-sm text-muted">Loading your yarn bag…</p>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4 animate-fade-up">
        <div>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-ink">
            Patterns
          </h1>
          <p className="mt-1 text-sm text-muted">
            {projects.length === 0
              ? "Start your first make"
              : `${groups.length} pattern${groups.length === 1 ? "" : "s"} · ${projects.length} make${projects.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 rounded-full border border-sage/25 bg-card px-3 py-1.5 text-sm text-moss"
            title="Consecutive days with a logged session"
          >
            <StreakFlameIcon className="h-4 w-4 text-sage-deep" />
            <span className="tabular-nums font-medium">{streak}</span>
            <span className="text-[11px] text-muted">streak</span>
          </div>
          <Link
            href="/projects/new"
            className="btn-primary rounded-xl px-4 py-2.5 text-sm font-medium"
          >
            New
          </Link>
        </div>
      </div>

      <section className="animate-fade-up-delay-1">
        <div className="mb-3 flex items-center justify-between">
          <Link
            href="/in-progress"
            className="flex items-center gap-1.5 font-[family-name:var(--font-fraunces)] text-lg text-ink"
          >
            In progress
            <span className="text-base text-muted" aria-hidden>
              ›
            </span>
          </Link>
          <span className="text-xs text-muted">{inProgressMakes.length}</span>
        </div>
        {inProgressMakes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-sage/30 px-4 py-8 text-center text-sm text-muted">
            No active makes — start a new project or resume a paused one.
          </p>
        ) : (
          <>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
              {inProgressMakes.map((project) => (
                <InProgressMakeCard
                  key={project.id}
                  project={project}
                  compact
                />
              ))}
            </div>
            {inProgressMakes.length > 1 && (
              <Link
                href="/in-progress"
                className="mt-3 inline-flex text-sm font-medium text-sage-deep"
              >
                See all {inProgressMakes.length} in progress ›
              </Link>
            )}
          </>
        )}
      </section>

      <section className="animate-fade-up-delay-2">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
            Folders
          </h2>
          <button
            type="button"
            onClick={() => setAddingFolder((v) => !v)}
            className="text-xs font-medium text-sage-deep"
          >
            {addingFolder ? "Cancel" : "Folder +"}
          </button>
        </div>
        {addingFolder && (
          <form
            className="mb-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!folderName.trim()) return;
              const folder = createFolder(folderName.trim());
              setFolderName("");
              setAddingFolder(false);
              router.push(`/folders/${folder.id}`);
            }}
          >
            <input
              className="field-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm"
              placeholder="Folder name"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              autoFocus
            />
            <button
              type="submit"
              className="btn-primary rounded-xl px-3 py-2 text-sm"
            >
              Add
            </button>
          </form>
        )}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
          <Link
            href={`/folders/${ALL_FOLDER_ID}`}
            className="stitch-card w-36 shrink-0 rounded-2xl p-4 text-left"
          >
            <p className="truncate text-sm font-medium text-ink">All patterns</p>
            <p className="mt-1 text-xs text-muted">
              {groups.length} pattern{groups.length === 1 ? "" : "s"}
            </p>
          </Link>
          {folders.map((folder) => (
            <Link
              key={folder.id}
              href={`/folders/${folder.id}`}
              className="stitch-card w-36 shrink-0 rounded-2xl p-4 text-left"
            >
              <p className="truncate text-sm font-medium text-ink">
                {folder.name}
              </p>
              <p className="mt-1 text-xs text-muted">
                {folder.patternKeys.length} pattern
                {folder.patternKeys.length === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
          <Link
            href={`/folders/${UNSORTED_FOLDER_ID}`}
            className="stitch-card w-36 shrink-0 rounded-2xl p-4 text-left"
          >
            <p className="truncate text-sm font-medium text-ink">Unsorted</p>
            <p className="mt-1 text-xs text-muted">
              {unsortedCount} pattern{unsortedCount === 1 ? "" : "s"}
            </p>
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <Link
            href="/todo"
            className="flex items-center gap-1.5 font-[family-name:var(--font-fraunces)] text-lg text-ink"
          >
            To do
            <span className="text-base text-muted" aria-hidden>
              ›
            </span>
          </Link>
          <span className="text-xs text-muted">{todoMakes.length}</span>
        </div>
        {todoMakes.length === 0 ? (
          <p className="text-sm text-muted">
            Patterns you’re saving for later show up here.
          </p>
        ) : (
          <ul className="space-y-2">
            {todoMakes.slice(0, 3).map((project) => {
              const makeNo = makeNumbersById(
                projects.filter((p) => patternKey(p) === patternKey(project)),
              ).get(project.id);
              return (
                <li key={project.id}>
                  <Link
                    href={`/patterns/${encodeURIComponent(patternKey(project))}`}
                    className="stitch-card flex items-center justify-between gap-3 rounded-2xl p-3 sm:p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {project.name}
                        {makeNo ? ` · make ${makeNo}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {craftLabel(project.craftType)}
                      </p>
                    </div>
                    <StatusBadge status="todo" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {todoMakes.length > 3 && (
          <Link
            href="/todo"
            className="mt-3 inline-flex text-sm font-medium text-sage-deep"
          >
            See all {todoMakes.length} to do ›
          </Link>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <Link
            href="/completed"
            className="flex items-center gap-1.5 font-[family-name:var(--font-fraunces)] text-lg text-ink"
          >
            Completed
            <span className="text-base text-muted" aria-hidden>
              ›
            </span>
          </Link>
          <span className="text-xs text-muted">{completedMakes.length}</span>
        </div>
        {completedMakes.length === 0 ? (
          <p className="text-sm text-muted">Finished makes will show up here.</p>
        ) : (
          <ul className="space-y-2">
            {completedMakes.slice(0, 3).map((project) => {
              const makeNo = makeNumbersById(
                projects.filter((p) => patternKey(p) === patternKey(project)),
              ).get(project.id);
              return (
                <li key={project.id}>
                  <Link
                    href={`/patterns/${encodeURIComponent(patternKey(project))}`}
                    className="stitch-card flex items-center justify-between gap-3 rounded-2xl p-3 sm:p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {project.name}
                        {makeNo ? ` · make ${makeNo}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {craftLabel(project.craftType)}
                        {project.completedAt
                          ? ` · Finished ${formatDate(project.completedAt)}`
                          : ""}
                      </p>
                    </div>
                    <StatusBadge status="finished" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {completedMakes.length > 3 && (
          <Link
            href="/completed"
            className="mt-3 inline-flex text-sm font-medium text-sage-deep"
          >
            See all {completedMakes.length} completed ›
          </Link>
        )}
      </section>
    </div>
  );
}
