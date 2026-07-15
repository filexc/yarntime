"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { createId } from "@/lib/id";
import {
  readPdfFile,
  sessionDraftDurationMs,
  sessionFromDateDuration,
  type SessionDraft,
} from "@/lib/files";
import { formatDurationLong } from "@/lib/format";
import { MAX_LOCAL_PDF_BYTES } from "@/lib/storage";
import type { CraftType, Project, ProjectInput, ProjectStatus } from "@/lib/types";

/** Prefill a new project with an existing pattern (fresh timers/sessions). */
export type PatternReuseSeed = {
  nameHint: string;
  craftType: CraftType;
  patternUrl: string | null;
  patternPdfName: string | null;
  patternPdfBlob: Blob | null;
  sourceName: string;
  sourceProjectId: string;
  patternFamilyId: string | null;
};

type Props = {
  initial?: Project;
  /** When creating from another project's pattern */
  patternSeed?: PatternReuseSeed;
  submitLabel: string;
  onSubmit: (input: ProjectInput) => void | Promise<void>;
  onCancel?: () => void;
  /** When true, allow attaching backfill sessions on create */
  allowBackfillSessions?: boolean;
};

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyDraft(): SessionDraft {
  return {
    id: createId(),
    date: toDateInputValue(new Date().toISOString()),
    hours: 0,
    minutes: 0,
    notes: "",
  };
}

export function ProjectForm({
  initial,
  patternSeed,
  submitLabel,
  onSubmit,
  onCancel,
  allowBackfillSessions = false,
}: Props) {
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const formId = useId();
  const [name, setName] = useState(
    initial?.name ?? patternSeed?.nameHint ?? "",
  );
  const [craftType, setCraftType] = useState<CraftType>(
    initial?.craftType ?? patternSeed?.craftType ?? "crochet",
  );
  const [status, setStatus] = useState<ProjectStatus>(
    initial?.status ?? "active",
  );
  const [progress, setProgress] = useState(initial?.progress ?? 0);
  const [startedDate, setStartedDate] = useState(
    toDateInputValue(initial?.createdAt) ||
      toDateInputValue(new Date().toISOString()),
  );
  const [completedDate, setCompletedDate] = useState(
    toDateInputValue(initial?.completedAt) ||
      (initial?.status === "finished"
        ? toDateInputValue(initial.updatedAt)
        : ""),
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [patternUrl, setPatternUrl] = useState(
    initial?.patternUrl ?? patternSeed?.patternUrl ?? "",
  );
  const [pdfName, setPdfName] = useState(
    initial?.patternPdfName ?? patternSeed?.patternPdfName ?? null,
  );
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(
    patternSeed?.patternPdfBlob ?? null,
  );
  const [pdfAttached, setPdfAttached] = useState(
    !!(
      initial?.patternPdfData ||
      initial?.patternPdfName ||
      patternSeed?.patternPdfBlob ||
      patternSeed?.patternPdfName
    ),
  );
  const [pdfCleared, setPdfCleared] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [sessionDrafts, setSessionDrafts] = useState<SessionDraft[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const isBackfill = status === "finished" || progress >= 100;
  const showBackfill = isBackfill;

  function handleStatusChange(next: ProjectStatus) {
    setStatus(next);
    if (next === "finished") {
      setProgress(100);
      if (!completedDate) {
        setCompletedDate(toDateInputValue(new Date().toISOString()));
      }
      if (!startedDate) {
        setStartedDate(toDateInputValue(new Date().toISOString()));
      }
    }
  }

  function handleProgressChange(next: number) {
    setProgress(next);
    if (next >= 100) {
      setStatus("finished");
      if (!completedDate) {
        setCompletedDate(toDateInputValue(new Date().toISOString()));
      }
      if (!startedDate) {
        setStartedDate(toDateInputValue(new Date().toISOString()));
      }
    } else if (status === "finished") {
      setStatus("active");
      setCompletedDate("");
    }
  }

  async function onPdf(file: File | undefined) {
    setPdfError(null);
    if (!file) return;
    setPdfBusy(true);
    try {
      const result = await readPdfFile(file);
      if ("error" in result) {
        setPdfError(result.error);
        return;
      }
      setPdfName(result.name);
      setPdfBlob(result.blob);
      setPdfAttached(true);
      setPdfCleared(false);
    } finally {
      setPdfBusy(false);
    }
  }

  function updateDraft(id: string, patch: Partial<SessionDraft>) {
    setSessionDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) return;

    const done = status === "finished" || progress >= 100;

    if (done && startedDate && completedDate && startedDate > completedDate) {
      setFormError("Start date can’t be after the completed date.");
      return;
    }

    const sessions =
      allowBackfillSessions && done
        ? sessionDrafts
            .map((draft) => {
              const built = sessionFromDateDuration(
                draft.date,
                draft.hours,
                draft.minutes,
              );
              if (!built) return null;
              return {
                startedAt: built.startedAt,
                endedAt: built.endedAt,
                durationMs: built.durationMs,
                notes: draft.notes,
              };
            })
            .filter((s): s is NonNullable<typeof s> => !!s)
        : undefined;

    if (
      allowBackfillSessions &&
      done &&
      sessionDrafts.length > 0 &&
      (!sessions || sessions.length === 0)
    ) {
      setFormError("Each session needs at least 1 minute of duration.");
      return;
    }

    void onSubmit({
      name,
      craftType,
      status: done ? "finished" : status,
      progress: done ? 100 : progress,
      startedAt: startedDate || null,
      completedAt: done
        ? completedDate || toDateInputValue(new Date().toISOString())
        : null,
      notes,
      patternUrl: patternUrl.trim() || null,
      ...(pdfCleared
        ? {
            patternPdfName: null,
            patternPdfBlob: null,
            patternPdfData: null,
          }
        : pdfBlob
          ? {
              patternPdfName: pdfName,
              patternPdfBlob: pdfBlob,
            }
          : {}),
      sessions,
    });
  }

  const field =
    "field-input mt-1.5 box-border block w-full min-w-0 max-w-full rounded-xl px-3 py-2.5";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-fade-up">
      {patternSeed && (
        <p className="rounded-xl bg-sage/10 px-4 py-3 text-sm text-moss">
          Pattern copied from “{patternSeed.sourceName}”. Rename if you like —
          timers and sessions start fresh on this project.
        </p>
      )}

      <label className="block text-sm font-medium text-moss">
        Project name
        <input
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Soft sage sweater"
          required
          autoFocus
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-moss">
          Craft
          <select
            className={field}
            value={craftType}
            onChange={(e) => setCraftType(e.target.value as CraftType)}
          >
            <option value="crochet">Crochet</option>
            <option value="knitting">Knitting</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-moss">
          Status
          <select
            className={field}
            value={status}
            onChange={(e) => handleStatusChange(e.target.value as ProjectStatus)}
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="todo">To do</option>
            <option value="finished">Finished</option>
          </select>
        </label>
      </div>
      {status === "todo" && (
        <p className="-mt-2 text-xs text-muted">
          Stash a pattern for later — it won’t show under In progress until you
          start working.
        </p>
      )}

      <div>
        <div className="flex items-center justify-between text-sm font-medium text-moss">
          <span>Progress</span>
          <span className="tabular-nums text-muted">{progress}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={progress}
          onChange={(e) => handleProgressChange(Number(e.target.value))}
          className="mt-2 w-full accent-[var(--sage-deep)]"
          disabled={status === "todo"}
        />
        <p className="mt-1 text-xs text-muted">
          Set to 100% (or Finished) to mark done — including for projects
          you&apos;re backfilling from elsewhere.
        </p>
      </div>

      <label className="block text-sm font-medium text-moss">
        Started on
        <input
          className={field}
          type="date"
          value={startedDate}
          onChange={(e) => setStartedDate(e.target.value)}
          required
        />
        <span className="mt-1 block text-xs font-normal text-muted">
          When you began this project — change anytime, even if it&apos;s still
          in progress.
        </span>
      </label>

      {showBackfill && (
        <div className="field-box min-w-0 space-y-4 overflow-hidden rounded-2xl p-4">
          <p className="text-sm font-medium text-ink">Backfill</p>
          <label className="block text-sm font-medium text-ink">
            Completed on
            <input
              className={field}
              type="date"
              value={completedDate}
              onChange={(e) => setCompletedDate(e.target.value)}
              required
            />
          </label>

          {allowBackfillSessions && (
            <div className="border-t border-sage/15 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Session times (optional)
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Log past sit-downs so your calendar and totals stay accurate.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSessionDrafts((prev) => [...prev, emptyDraft()])
                  }
                  className="btn-secondary shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Add session
                </button>
              </div>

              {sessionDrafts.length > 0 && (
                <ul className="mt-3 space-y-3">
                  {sessionDrafts.map((draft, index) => {
                    const durationMs = sessionDraftDurationMs(draft);
                    return (
                      <li
                        key={draft.id}
                        className="field-box min-w-0 overflow-hidden rounded-xl p-3"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-xs font-medium text-muted">
                            Session {index + 1}
                            {durationMs >= 1000
                              ? ` · ${formatDurationLong(durationMs)}`
                              : ""}
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                message: `Remove session ${index + 1}?`,
                                confirmLabel: "Remove",
                              });
                              if (!ok) return;
                              setSessionDrafts((prev) =>
                                prev.filter((d) => d.id !== draft.id),
                              );
                            }}
                            className="shrink-0 text-xs text-danger/80 hover:text-danger"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="space-y-2">
                          <label className="block w-full min-w-0 text-xs font-medium text-moss">
                            Date
                            <input
                              className={field}
                              type="date"
                              value={draft.date}
                              onChange={(e) =>
                                updateDraft(draft.id, { date: e.target.value })
                              }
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
                                value={draft.hours === 0 ? "" : draft.hours}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  updateDraft(draft.id, {
                                    hours:
                                      raw === ""
                                        ? 0
                                        : Math.min(
                                            24,
                                            Math.max(0, Number(raw) || 0),
                                          ),
                                  });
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
                                value={draft.minutes === 0 ? "" : draft.minutes}
                                onFocus={(e) => e.target.select()}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  updateDraft(draft.id, {
                                    minutes:
                                      raw === ""
                                        ? 0
                                        : Math.min(
                                            59,
                                            Math.max(0, Number(raw) || 0),
                                          ),
                                  });
                                }}
                              />
                            </label>
                          </div>
                        </div>
                        <label className="mt-2 block w-full min-w-0 text-xs font-medium text-moss">
                          Notes
                          <input
                            className={field}
                            value={draft.notes}
                            onChange={(e) =>
                              updateDraft(draft.id, { notes: e.target.value })
                            }
                            placeholder="Optional"
                          />
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <label className="block text-sm font-medium text-moss">
        Pattern link (optional)
        <input
          className={field}
          type="url"
          value={patternUrl}
          onChange={(e) => setPatternUrl(e.target.value)}
          placeholder="https://…"
        />
      </label>

      <div>
        <p className="text-sm font-medium text-moss">Pattern PDF (optional)</p>
        <p className="mt-1 text-xs text-muted">
          Stored on this device via IndexedDB (max ~
          {Math.round(MAX_LOCAL_PDF_BYTES / 1024 / 1024)}MB).
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pdfBusy}
            onClick={() => fileRef.current?.click()}
            className="btn-secondary rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-60"
          >
            {pdfBusy ? "Uploading…" : pdfAttached ? "Replace PDF" : "Choose PDF"}
          </button>
          <input
            id={`${formId}-pdf`}
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => onPdf(e.target.files?.[0])}
          />
          {pdfAttached && (
            <>
              <span className="text-sm text-sage-deep truncate max-w-[12rem]">
                {pdfName ?? "PDF attached"}
              </span>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    message: `Remove${pdfName ? ` “${pdfName}”` : " this PDF"}?`,
                    confirmLabel: "Remove",
                  });
                  if (!ok) return;
                  setPdfBlob(null);
                  setPdfName(null);
                  setPdfAttached(false);
                  setPdfCleared(true);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="text-sm text-danger/80 hover:text-danger"
              >
                Remove
              </button>
            </>
          )}
        </div>
        {pdfError && <p className="mt-2 text-sm text-danger">{pdfError}</p>}
      </div>

      <label className="block text-sm font-medium text-moss">
        Notes
        <textarea
          className={`${field} min-h-[100px] resize-y`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Yarn, hook size, reminders…"
        />
      </label>

      {formError && <p className="text-sm text-danger">{formError}</p>}

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="submit"
          className="btn-primary rounded-xl px-5 py-2.5 text-sm font-medium"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
