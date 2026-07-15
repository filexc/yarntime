"use client";

import { useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { ManualSessionForm } from "@/components/ManualSessionForm";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatDateTime, formatDuration, formatDurationLong } from "@/lib/format";
import type { Session } from "@/lib/types";

function isDateOnlySession(session: Session): boolean {
  const start = new Date(session.startedAt);
  if (start.getHours() !== 12 || start.getMinutes() !== 0) return false;
  const expectedEnd = start.getTime() + session.durationMs;
  return Math.abs(new Date(session.endedAt).getTime() - expectedEnd) < 2000;
}

export function SessionList({
  projectId,
  allowLiveTimer = true,
}: {
  projectId: string;
  allowLiveTimer?: boolean;
}) {
  const { getSessionsForProject, getTotalMsForProject, deleteSession } =
    useStore();
  const confirm = useConfirm();
  const [showManual, setShowManual] = useState(false);
  const sessions = getSessionsForProject(projectId);
  const totalMs = getTotalMsForProject(projectId);

  return (
    <section className="animate-fade-up-delay-1">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Sessions
        </h2>
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted">
            Total {formatDurationLong(totalMs)}
          </p>
          {!showManual && (
            <button
              type="button"
              onClick={() => setShowManual(true)}
              className="btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
            >
              {allowLiveTimer ? "Add manually" : "Backfill session"}
            </button>
          )}
        </div>
      </div>

      {showManual && (
        <div className="mb-3">
          <ManualSessionForm
            projectId={projectId}
            onSaved={() => setShowManual(false)}
            onCancel={() => setShowManual(false)}
          />
        </div>
      )}

      {sessions.length === 0 && !showManual ? (
        <p className="rounded-2xl border border-dashed border-sage/30 px-4 py-8 text-center text-sm text-muted">
          {allowLiveTimer ? (
            <>
              No sessions yet. Start the timer, or{" "}
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="text-sage-deep underline-offset-2 hover:underline"
              >
                add one manually
              </button>{" "}
              if you forgot.
            </>
          ) : (
            <>
              No sessions logged.{" "}
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="text-sage-deep underline-offset-2 hover:underline"
              >
                Backfill a session
              </button>{" "}
              if you forgot one.
            </>
          )}
        </p>
      ) : sessions.length === 0 ? null : (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="field-box flex items-start justify-between gap-3 rounded-xl px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-medium tabular-nums text-ink">
                  {formatDuration(session.durationMs)}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {isDateOnlySession(session)
                    ? formatDate(session.startedAt)
                    : `${formatDateTime(session.startedAt)} → ${formatDateTime(session.endedAt)}`}
                </p>
                {session.notes && (
                  <p className="mt-1.5 text-sm text-charcoal/80">{session.notes}</p>
                )}
                {session.progressAfter !== null && (
                  <p className="mt-1.5 text-xs font-medium text-sage-deep">
                    Progress
                    {session.progressBefore !== null
                      ? ` ${session.progressBefore}% → `
                      : " "}
                    {session.progressAfter}%
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    message: "Delete this session? This cannot be undone.",
                  });
                  if (ok) deleteSession(session.id);
                }}
                className="shrink-0 text-xs text-danger/80 hover:text-danger"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
