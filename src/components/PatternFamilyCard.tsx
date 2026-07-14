"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { craftLabel, formatDurationLong } from "@/lib/format";
import {
  basePatternName,
  makeNumbersById,
  sortMakesByOrder,
} from "@/lib/patternFamily";
import type { Project } from "@/lib/types";

type Props = {
  projects: Project[];
  totalMsById: Record<string, number>;
  timingIds: Set<string>;
  index: number;
};

export function PatternFamilyCard({
  projects,
  totalMsById,
  timingIds,
  index,
}: Props) {
  const [open, setOpen] = useState(true);
  const delayClass =
    index === 0
      ? "animate-fade-up"
      : index === 1
        ? "animate-fade-up-delay-1"
        : "animate-fade-up-delay-2";

  const ordered = sortMakesByOrder(projects);
  const makeNo = makeNumbersById(projects);
  const title = basePatternName(ordered[0]?.name ?? "Pattern");
  const craft = ordered[0]?.craftType ?? "crochet";
  const familyTotal = projects.reduce(
    (sum, p) => sum + (totalMsById[p.id] ?? 0),
    0,
  );
  const anyTiming = projects.some((p) => timingIds.has(p.id));

  return (
    <div className={`stitch-card rounded-2xl p-4 sm:p-5 ${delayClass}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-sage-deep">
            Pattern · {projects.length} make{projects.length === 1 ? "" : "s"}
          </p>
          <h2 className="mt-0.5 font-[family-name:var(--font-fraunces)] text-xl text-ink truncate">
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {craftLabel(craft)}
            {familyTotal > 0
              ? ` · ${formatDurationLong(familyTotal)} across all makes`
              : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {anyTiming && (
            <span className="animate-tick text-xs font-medium text-sage-deep">
              ● timing
            </span>
          )}
          <span className="text-xs text-muted">{open ? "Hide" : "Show"}</span>
        </div>
      </button>

      {open && (
        <ul className="mt-4 space-y-2 border-t border-sage/15 pt-3">
          {ordered.map((project) => {
            const totalMs = totalMsById[project.id] ?? 0;
            const n = makeNo.get(project.id) ?? 0;
            return (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 hover:bg-white/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      Make {n}
                      {basePatternName(project.name) !== title
                        ? ` · ${project.name}`
                        : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {project.progress}%
                      {totalMs > 0
                        ? ` · ${formatDurationLong(totalMs)} logged`
                        : " · no time yet"}
                    </p>
                  </div>
                  <StatusBadge status={project.status} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
