"use client";

import Link from "next/link";
import { useMemo } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useStore } from "@/context/StoreContext";
import { craftLabel, formatDate } from "@/lib/format";
import { makeNumbersById } from "@/lib/patternFamily";
import { isProjectFinished, patternKey } from "@/lib/patternKey";

export default function CompletedPage() {
  const { ready, projects } = useStore();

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

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-sage-deep">
          ← Patterns
        </Link>
        <h1 className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl text-ink">
          Completed
        </h1>
        <p className="mt-1 text-sm text-muted">
          {completedMakes.length} finished make
          {completedMakes.length === 1 ? "" : "s"}
        </p>
      </div>

      {completedMakes.length === 0 ? (
        <p className="text-sm text-muted">No completed makes yet.</p>
      ) : (
        <ul className="space-y-2">
          {completedMakes.map((project) => {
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
    </div>
  );
}
