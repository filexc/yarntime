"use client";

import { useEffect, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useStore } from "@/context/StoreContext";
import type { Counter } from "@/lib/types";

type Props = {
  projectId: string;
  counters: Counter[];
  /**
   * When true (e.g. finished makes), counter values stay locked until
   * you tap Edit values. What counters exist is always editable.
   */
  lockValuesByDefault?: boolean;
};

export function CounterPanel({
  projectId,
  counters,
  lockValuesByDefault = false,
}: Props) {
  const {
    addCounter,
    renameCounter,
    adjustCounter,
    setCounterValue,
    setCounterStep,
    deleteCounter,
  } = useStore();
  const confirm = useConfirm();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [valuesUnlocked, setValuesUnlocked] = useState(!lockValuesByDefault);

  useEffect(() => {
    setValuesUnlocked(!lockValuesByDefault);
  }, [lockValuesByDefault, projectId]);

  const canEditValues = valuesUnlocked;

  return (
    <section className="stitch-card animate-fade-up rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Counters
        </h2>
        <div className="flex items-center gap-2">
          {lockValuesByDefault && (
            <button
              type="button"
              onClick={() => setValuesUnlocked((v) => !v)}
              className={
                canEditValues
                  ? "btn-primary rounded-lg px-3 py-1.5 text-xs font-medium"
                  : "btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
              }
            >
              {canEditValues ? "Done" : "Edit values"}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              addCounter(projectId, `Counter ${counters.length + 1}`)
            }
            className="btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
          >
            Add counter
          </button>
        </div>
      </div>

      {lockValuesByDefault && !canEditValues && counters.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          You can add, rename, or remove counters anytime. Tap Edit values to
          change the numbers.
        </p>
      )}

      {counters.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Add renameable counters for rows, rounds, repeats, or anything you
          need to track mid-project.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {counters.map((counter) => {
            const step = counter.step ?? 1;
            return (
              <li
                key={counter.id}
                className="field-box rounded-xl px-3 py-3"
              >
                <div className="flex items-center gap-2">
                  {editingId === counter.id ? (
                    <input
                      className="field-input min-w-0 flex-1 rounded-lg px-2 py-1.5 text-sm"
                      value={counter.name}
                      autoFocus
                      onChange={(e) =>
                        renameCounter(projectId, counter.id, e.target.value)
                      }
                      onBlur={() => setEditingId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setEditingId(null);
                      }}
                      aria-label="Counter name"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingId(counter.id)}
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium text-ink hover:underline"
                      title="Rename"
                    >
                      {counter.name}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        message: `Delete the counter “${counter.name}”? This cannot be undone.`,
                      });
                      if (ok) deleteCounter(projectId, counter.id);
                    }}
                    className="shrink-0 text-xs text-danger/80 hover:text-danger"
                    aria-label={`Delete ${counter.name}`}
                  >
                    Remove
                  </button>
                </div>

                <label className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
                  <span>Step</span>
                  <select
                    className="field-input rounded-lg px-2 py-1 text-sm text-ink disabled:opacity-60"
                    value={step}
                    disabled={!canEditValues}
                    onChange={(e) =>
                      setCounterStep(
                        projectId,
                        counter.id,
                        Number(e.target.value),
                      )
                    }
                    aria-label={`${counter.name} increment`}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mt-3 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={!canEditValues}
                    onClick={() =>
                      adjustCounter(projectId, counter.id, -step)
                    }
                    className="btn-secondary flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-lg font-medium disabled:opacity-40"
                    aria-label={`Decrease ${counter.name} by ${step}`}
                  >
                    −{step > 1 ? step : ""}
                  </button>
                  <input
                    type="number"
                    disabled={!canEditValues}
                    className="field-input w-20 rounded-xl py-2 text-center font-[family-name:var(--font-fraunces)] text-2xl tabular-nums disabled:opacity-60"
                    value={counter.value}
                    onChange={(e) =>
                      setCounterValue(
                        projectId,
                        counter.id,
                        Number(e.target.value),
                      )
                    }
                    aria-label={`${counter.name} value`}
                  />
                  <button
                    type="button"
                    disabled={!canEditValues}
                    onClick={() => adjustCounter(projectId, counter.id, step)}
                    className="btn-primary flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-lg font-medium disabled:opacity-40"
                    aria-label={`Increase ${counter.name} by ${step}`}
                  >
                    +{step > 1 ? step : ""}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
