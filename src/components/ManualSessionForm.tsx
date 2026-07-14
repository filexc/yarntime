"use client";

import { useState, type FormEvent } from "react";
import { SessionProgressModal } from "@/components/SessionProgressModal";
import { useStore } from "@/context/StoreContext";
import { sessionFromDateDuration } from "@/lib/files";
import { formatDurationLong } from "@/lib/format";
import type { Session } from "@/lib/types";

type Props = {
  projectId: string;
  onSaved?: () => void;
  onCancel?: () => void;
};

function todayDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ManualSessionForm({ projectId, onSaved, onCancel }: Props) {
  const { addManualSession, getProject } = useStore();
  const project = getProject(projectId);
  const [date, setDate] = useState(todayDate());
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progressPrompt, setProgressPrompt] = useState<{
    session: Session;
    progress: number;
  } | null>(null);

  const built = sessionFromDateDuration(date, hours, minutes);
  const durationMs = built?.durationMs ?? 0;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!built) {
      setError("Enter at least 1 minute of time.");
      return;
    }
    const before = project?.progress ?? 0;
    const session = addManualSession(projectId, {
      startedAt: built.startedAt,
      endedAt: built.endedAt,
      notes,
    });
    if (!session) {
      setError("Couldn’t save that session. Check the date and duration.");
      return;
    }
    setProgressPrompt({ session, progress: before });
  }

  const field =
    "mt-1.5 box-border block w-full min-w-0 max-w-full rounded-xl border border-sage/25 bg-white/70 px-3 py-2 text-sm text-charcoal";

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="min-w-0 overflow-hidden rounded-xl border border-sage/20 bg-white/55 p-4"
      >
        <p className="text-sm font-medium text-moss">Add session manually</p>
        <p className="mt-0.5 text-xs text-muted">
          For times you forgot to start the stopwatch — just the date and how
          long you worked.
        </p>

        <div className="mt-3 space-y-2">
          <label className="block w-full min-w-0 text-xs font-medium text-moss">
            Date
            <input
              className={field}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0 text-xs font-medium text-moss">
              Hours
              <input
                className={field}
                type="number"
                inputMode="numeric"
                min={0}
                max={24}
                placeholder="0"
                value={hours === 0 ? "" : hours}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const raw = e.target.value;
                  setHours(
                    raw === "" ? 0 : Math.min(24, Math.max(0, Number(raw) || 0)),
                  );
                }}
              />
            </label>
            <label className="block min-w-0 text-xs font-medium text-moss">
              Minutes
              <input
                className={field}
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                placeholder="0"
                value={minutes === 0 ? "" : minutes}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const raw = e.target.value;
                  setMinutes(
                    raw === "" ? 0 : Math.min(59, Math.max(0, Number(raw) || 0)),
                  );
                }}
              />
            </label>
          </div>
        </div>

        <label className="mt-2 block w-full min-w-0 text-xs font-medium text-moss">
          Notes
          <input
            className={field}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
          />
        </label>

        {durationMs >= 60_000 && (
          <p className="mt-2 text-xs text-muted">
            Duration: {formatDurationLong(durationMs)}
          </p>
        )}
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="submit"
            className="btn-primary rounded-xl px-4 py-2 text-sm font-medium"
          >
            Save session
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="btn-secondary rounded-xl px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {progressPrompt && (
        <SessionProgressModal
          session={progressPrompt.session}
          currentProgress={progressPrompt.progress}
          onClose={() => {
            setProgressPrompt(null);
            onSaved?.();
          }}
        />
      )}
    </>
  );
}
