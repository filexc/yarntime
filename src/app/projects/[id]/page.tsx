"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { CounterPanel } from "@/components/CounterPanel";
import { PatternPanel } from "@/components/PatternPanel";
import { PatternSiblings } from "@/components/PatternSiblings";
import { ProgressPanel } from "@/components/ProgressPanel";
import { SessionList } from "@/components/SessionList";
import { StatusBadge } from "@/components/StatusBadge";
import { Stopwatch } from "@/components/Stopwatch";
import { useStore } from "@/context/StoreContext";
import { craftLabel, formatDate, formatDurationLong } from "@/lib/format";
import { makeNumberFor } from "@/lib/patternFamily";
import { isProjectFinished, isProjectTodo } from "@/lib/patternKey";

function ProjectDetailInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const confirm = useConfirm();
  const id = String(params.id);
  const {
    ready,
    getProject,
    getFamilyProjects,
    getTotalMsForProject,
    deleteProject,
    startTimer,
    activeTimers,
  } = useStore();
  const autoStarted = useRef(false);

  const project = ready ? getProject(id) : undefined;
  const finished = project ? isProjectFinished(project) : false;
  const todo = project ? isProjectTodo(project) : false;
  const canLive = !!project && !finished;

  useEffect(() => {
    if (!ready || autoStarted.current || !project) return;
    if (searchParams.get("session") !== "1") return;
    autoStarted.current = true;
    if (!isProjectFinished(project)) {
      const timer = activeTimers[id];
      if (!timer || timer.state === "idle") {
        startTimer(id);
      }
    }
    router.replace(`/projects/${id}`, { scroll: false });
  }, [ready, searchParams, id, startTimer, activeTimers, router, project]);

  if (!ready) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  if (!project) {
    return (
      <div className="animate-fade-up rounded-2xl border border-dashed border-sage/30 px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-fraunces)] text-xl text-ink">
          Project not found
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-sage-deep underline-offset-2 hover:underline"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  const totalMs = getTotalMsForProject(project.id);
  const family = project.patternFamilyId
    ? getFamilyProjects(project.patternFamilyId)
    : [];
  const makeNumber =
    family.length >= 2 ? makeNumberFor(project, family) : null;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {makeNumber !== null && (
              <p className="text-[11px] font-medium uppercase tracking-wide text-sage-deep">
                Make {makeNumber} of {family.length}
              </p>
            )}
            <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-ink">
              {project.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
              <StatusBadge status={project.status} />
              <span>{craftLabel(project.craftType)}</span>
              <span>·</span>
              <span>{project.progress}%</span>
              <span>·</span>
              <span>Started {formatDate(project.createdAt)}</span>
              {project.completedAt && (
                <>
                  <span>·</span>
                  <span>Done {formatDate(project.completedAt)}</span>
                </>
              )}
              {totalMs > 0 && (
                <>
                  <span>·</span>
                  <span>{formatDurationLong(totalMs)} total</span>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/projects/new?from=${project.id}`}
              className="btn-secondary rounded-xl px-3 py-2 text-sm font-medium"
            >
              Make again
            </Link>
            <Link
              href={`/projects/${project.id}/edit`}
              className="btn-secondary rounded-xl px-3 py-2 text-sm font-medium"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  message: `Delete “${project.name}” and all its sessions? This cannot be undone.`,
                });
                if (!ok) return;
                deleteProject(project.id);
                router.push("/");
              }}
              className="rounded-xl px-3 py-2 text-sm text-danger/90 hover:bg-danger/10"
            >
              Delete
            </button>
          </div>
        </div>

        {project.notes && (
          <p className="field-box mt-4 whitespace-pre-wrap rounded-xl px-4 py-3 text-sm text-ink">
            {project.notes}
          </p>
        )}

        {finished && (
          <p className="mt-3 text-sm text-muted">
            This make is finished — you can backfill sessions below, but not
            start a live timer. Use Make again to begin a new make.
          </p>
        )}
        {todo && (
          <p className="mt-3 text-sm text-muted">
            Stashed for later — start the timer when you’re ready and it’ll move
            to In progress.
          </p>
        )}
      </div>

      {canLive && (
        <ProgressPanel projectId={project.id} progress={project.progress} />
      )}
      <CounterPanel
        projectId={project.id}
        counters={project.counters}
        lockValuesByDefault={finished || todo}
      />
      {canLive && <Stopwatch projectId={project.id} />}
      <SessionList projectId={project.id} allowLiveTimer={canLive} />
      <PatternSiblings project={project} />
      <PatternPanel project={project} />
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <ProjectDetailInner />
    </Suspense>
  );
}
