"use client";

import { useEffect, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { SessionProgressModal } from "@/components/SessionProgressModal";
import { useStore } from "@/context/StoreContext";
import { formatDuration } from "@/lib/format";
import type { Session } from "@/lib/types";

export function Stopwatch({ projectId }: { projectId: string }) {
  const {
    activeTimers,
    getProject,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    discardTimer,
    updateTimerNotes,
    getLiveElapsedMs,
  } = useStore();
  const confirm = useConfirm();

  const timer = activeTimers[projectId];
  const state = timer?.state ?? "idle";
  const project = getProject(projectId);
  const [tick, setTick] = useState(0);
  const [notes, setNotes] = useState(timer?.notes ?? "");
  const [progressPrompt, setProgressPrompt] = useState<{
    session: Session;
    progress: number;
  } | null>(null);

  useEffect(() => {
    setNotes(timer?.notes ?? "");
  }, [timer?.notes, projectId]);

  useEffect(() => {
    if (state !== "running") return;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [state]);

  void tick;
  const elapsed = getLiveElapsedMs(projectId);

  function handleStart() {
    startTimer(projectId);
  }

  function handleStop() {
    const before = project?.progress ?? 0;
    const session = stopTimer(projectId, notes);
    setNotes("");
    if (session) {
      setProgressPrompt({ session, progress: before });
    }
  }

  async function handleDiscard() {
    const ok = await confirm({
      message:
        "Discard this session? The timer will reset and nothing will be logged.",
      confirmLabel: "Discard",
    });
    if (!ok) return;
    discardTimer(projectId);
    setNotes("");
  }

  return (
    <>
      <section className="stitch-card rounded-2xl p-5 sm:p-6 animate-fade-up">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
            Session timer
          </h2>
          {state === "running" && (
            <span className="animate-tick text-xs font-medium uppercase tracking-wide text-sage-deep">
              Running
            </span>
          )}
          {state === "paused" && (
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              Paused
            </span>
          )}
        </div>

        <p
          className={`mt-4 font-[family-name:var(--font-fraunces)] text-5xl tabular-nums tracking-tight text-ink sm:text-6xl ${
            state === "running" ? "animate-soft-pulse rounded-2xl" : ""
          }`}
        >
          {formatDuration(elapsed)}
        </p>

        <label className="mt-5 block text-sm font-medium text-moss">
          Session notes
          <textarea
            className="mt-1.5 w-full resize-y rounded-xl border border-sage/25 bg-white/70 px-3 py-2 text-sm text-charcoal placeholder:text-muted/60"
            rows={2}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              updateTimerNotes(projectId, e.target.value);
            }}
            placeholder="What are you working on this session?"
          />
        </label>

        <div className="mt-5 flex flex-wrap gap-2">
          {state === "idle" && (
            <button
              type="button"
              onClick={handleStart}
              className="btn-primary rounded-xl px-5 py-2.5 text-sm font-medium"
            >
              Start
            </button>
          )}
          {state === "running" && (
            <>
              <button
                type="button"
                onClick={() => pauseTimer(projectId)}
                className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Pause
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="btn-primary rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Stop & save
              </button>
              <button
                type="button"
                onClick={() => void handleDiscard()}
                className="rounded-xl px-5 py-2.5 text-sm text-danger/90 hover:bg-danger/10"
              >
                Discard
              </button>
            </>
          )}
          {state === "paused" && (
            <>
              <button
                type="button"
                onClick={() => resumeTimer(projectId)}
                className="btn-primary rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium"
              >
                Stop & save
              </button>
              <button
                type="button"
                onClick={() => void handleDiscard()}
                className="rounded-xl px-5 py-2.5 text-sm text-danger/90 hover:bg-danger/10"
              >
                Discard
              </button>
            </>
          )}
        </div>
      </section>

      {progressPrompt && (
        <SessionProgressModal
          session={progressPrompt.session}
          currentProgress={progressPrompt.progress}
          onClose={() => setProgressPrompt(null)}
        />
      )}
    </>
  );
}
