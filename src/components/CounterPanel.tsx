"use client";

import { useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useStore } from "@/context/StoreContext";
import type { Counter } from "@/lib/types";

type Props = {
  projectId: string;
  counters: Counter[];
};

export function CounterPanel({ projectId, counters }: Props) {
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

  return (
    <section className="stitch-card animate-fade-up rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Counters
        </h2>
        <button
          type="button"
          onClick={() => addCounter(projectId, `Counter ${counters.length + 1}`)}
          className="btn-secondary rounded-lg px-3 py-1.5 text-xs font-medium"
        >
          Add counter
        </button>
      </div>

      {counters.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Add renameable counters for rows, rounds, repeats, or anything you need
          to track mid-project.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {counters.map((counter) => {
            const step = counter.step ?? 1;
            return (
              <li
                key={counter.id}
                className="rounded-xl border border-sage/15 bg-white/50 px-3 py-3"
              >
                <div className="flex items-center gap-2">
                  {editingId === counter.id ? (
                    <input
                      className="min-w-0 flex-1 rounded-lg border border-sage/25 bg-white/80 px-2 py-1.5 text-sm"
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
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium text-moss hover:underline"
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
                    className="rounded-lg border border-sage/25 bg-white/80 px-2 py-1 text-sm text-moss"
                    value={step}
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
                    onClick={() =>
                      adjustCounter(projectId, counter.id, -step)
                    }
                    className="btn-secondary flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-lg font-medium"
                    aria-label={`Decrease ${counter.name} by ${step}`}
                  >
                    −{step > 1 ? step : ""}
                  </button>
                  <input
                    type="number"
                    className="w-20 rounded-xl border border-sage/25 bg-white/80 py-2 text-center font-[family-name:var(--font-fraunces)] text-2xl tabular-nums text-ink"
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
                    onClick={() => adjustCounter(projectId, counter.id, step)}
                    className="btn-primary flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-lg font-medium"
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
