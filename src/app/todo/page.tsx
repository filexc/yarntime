"use client";

import Link from "next/link";
import { useMemo } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useStore } from "@/context/StoreContext";
import { craftLabel } from "@/lib/format";
import { makeNumbersById } from "@/lib/patternFamily";
import { isProjectTodo, patternKey } from "@/lib/patternKey";

export default function TodoPage() {
  const { ready, projects } = useStore();

  const todoMakes = useMemo(
    () =>
      projects
        .filter(isProjectTodo)
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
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
          To do
        </h1>
        <p className="mt-1 text-sm text-muted">
          {todoMakes.length} stashed pattern
          {todoMakes.length === 1 ? "" : "s"} · ready when you are
        </p>
      </div>

      {todoMakes.length === 0 ? (
        <p className="text-sm text-muted">
          No to-do patterns. When you add a project, set status to To do to park
          it for later.
        </p>
      ) : (
        <ul className="space-y-2">
          {todoMakes.map((project) => {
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
                    </p>
                  </div>
                  <StatusBadge status="todo" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
