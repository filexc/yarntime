"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { PatternPanel } from "@/components/PatternPanel";
import { PlayIcon } from "@/components/SessionIcons";
import { StatusBadge } from "@/components/StatusBadge";
import { useStore } from "@/context/StoreContext";
import { craftLabel, formatDate, formatDurationLong } from "@/lib/format";
import {
  basePatternName,
  makeNumbersById,
  sortMakesByOrder,
} from "@/lib/patternFamily";
import {
  isProjectFinished,
  isProjectInProgress,
  isProjectTodo,
} from "@/lib/patternKey";

export default function PatternDetailPage() {
  const params = useParams();
  const router = useRouter();
  const confirm = useConfirm();
  const key = decodeURIComponent(String(params.key));
  const {
    ready,
    folders,
    getProjectsForPatternKey,
    getTotalMsForProject,
    startTimer,
    activeTimers,
    togglePatternInFolder,
    createFolder,
    deleteProject,
  } = useStore();

  const [folderOpen, setFolderOpen] = useState(false);
  const [newFolder, setNewFolder] = useState("");

  const makes = useMemo(
    () => (ready ? sortMakesByOrder(getProjectsForPatternKey(key)) : []),
    [ready, getProjectsForPatternKey, key],
  );
  const makeNo = makeNumbersById(makes);
  const title = basePatternName(makes[0]?.name ?? "Pattern");
  const primary =
    makes.find(isProjectInProgress) ??
    makes.find(isProjectTodo) ??
    makes[makes.length - 1];
  const activeCount = makes.filter(isProjectInProgress).length;
  const todoCount = makes.filter(isProjectTodo).length;

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  if (makes.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-ink">Pattern not found</p>
        <Link href="/" className="mt-3 inline-block text-sm text-sage-deep underline">
          Back
        </Link>
      </div>
    );
  }

  function startWorkingOnMake(projectId: string) {
    const make = makes.find((m) => m.id === projectId);
    if (!make || isProjectFinished(make)) {
      router.push(`/projects/new?from=${primary!.id}`);
      return;
    }
    // Active, paused, or to-do — startTimer promotes to-do → active.
    const timer = activeTimers[projectId];
    if (!timer || timer.state === "idle") startTimer(projectId);
    router.push(`/projects/${projectId}`);
  }

  function startWorking() {
    const active = makes.find(isProjectInProgress);
    if (active) {
      startWorkingOnMake(active.id);
      return;
    }
    const todo = makes.find(isProjectTodo);
    if (todo) {
      startWorkingOnMake(todo.id);
      return;
    }
    // All makes finished — working again means a new make of this pattern.
    router.push(`/projects/new?from=${primary!.id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-sage-deep">
          ← Patterns
        </Link>
        <h1 className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl text-ink">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {craftLabel(makes[0]!.craftType)} · {makes.length} make
          {makes.length === 1 ? "" : "s"} · {activeCount} active
          {todoCount > 0 ? ` · ${todoCount} to do` : ""}
        </p>
      </div>

      <button
        type="button"
        onClick={startWorking}
        className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-medium"
      >
        <PlayIcon className="h-5 w-5" />
        Start working
      </button>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href={`/projects/new?from=${primary!.id}`}
          className="btn-secondary rounded-xl px-2 py-3 text-center text-sm font-medium"
        >
          Make again
        </Link>
        <button
          type="button"
          onClick={() => setFolderOpen((v) => !v)}
          className="btn-secondary rounded-xl px-2 py-3 text-sm font-medium"
        >
          Folders
        </button>
      </div>

      {folderOpen && (
        <section className="stitch-card space-y-2 rounded-2xl p-4">
          <p className="text-sm font-medium text-moss">
            Add this pattern to folders
          </p>
          <p className="text-xs text-muted">
            A pattern can live in more than one folder.
          </p>
          <ul className="space-y-1">
            {folders.map((f) => {
              const on = f.patternKeys.includes(key);
              return (
                <li key={f.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-mist/40">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => togglePatternInFolder(key, f.id)}
                    />
                    {f.name}
                  </label>
                </li>
              );
            })}
          </ul>
          <form
            className="flex gap-2 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFolder.trim()) return;
              const folder = createFolder(newFolder.trim());
              togglePatternInFolder(key, folder.id);
              setNewFolder("");
            }}
          >
            <input
              className="min-w-0 flex-1 rounded-xl border border-sage/25 bg-card px-3 py-2 text-sm"
              placeholder="New folder"
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
            />
            <button type="submit" className="btn-primary rounded-xl px-3 py-2 text-sm">
              Add
            </button>
          </form>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
            Projects
          </h2>
          <span className="text-xs text-muted">{activeCount} active</span>
        </div>
        <ul className="space-y-2">
          {makes.map((make) => {
            const n = makeNo.get(make.id);
            const ms = getTotalMsForProject(make.id);
            const inProgress = isProjectInProgress(make);
            const todo = isProjectTodo(make);
            const finished = isProjectFinished(make);
            return (
              <li key={make.id} className="stitch-card rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      Make {n}
                      {basePatternName(make.name) !== title
                        ? ` · ${make.name}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {inProgress
                        ? `${make.progress}%`
                        : todo
                          ? "Saved for later"
                          : make.completedAt
                            ? `Finished ${formatDate(make.completedAt)}`
                            : "Finished"}
                      {ms > 0 ? ` · ${formatDurationLong(ms)}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={make.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {inProgress || todo ? (
                    <button
                      type="button"
                      onClick={() => startWorkingOnMake(make.id)}
                      className="btn-primary rounded-lg px-3 py-1.5 text-xs font-medium"
                    >
                      {todo ? "Start working" : "Start session"}
                    </button>
                  ) : finished ? (
                    <Link
                      href={`/projects/new?from=${make.id}`}
                      className="btn-primary rounded-lg px-3 py-1.5 text-xs font-medium"
                    >
                      New make
                    </Link>
                  ) : null}
                  <Link
                    href={`/projects/${make.id}`}
                    className="btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    className="rounded-lg px-3 py-1.5 text-xs text-danger"
                    onClick={async () => {
                      const ok = await confirm({
                        message: `Delete make ${n}? Sessions for this make will be removed.`,
                      });
                      if (!ok) return;
                      deleteProject(make.id);
                      if (makes.length <= 1) router.push("/");
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
          <li>
            <Link
              href={`/projects/new?from=${primary!.id}`}
              className="flex min-h-[5rem] items-center justify-center rounded-2xl border border-dashed border-sage/40 text-2xl text-sage-deep"
            >
              +
            </Link>
          </li>
        </ul>
      </section>

      {primary && <PatternPanel project={primary} />}
    </div>
  );
}
