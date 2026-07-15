"use client";

import Link from "next/link";
import { useMemo } from "react";
import { InProgressMakeCard } from "@/components/InProgressMakeCard";
import { useStore } from "@/context/StoreContext";
import { isProjectInProgress } from "@/lib/patternKey";

export default function InProgressPage() {
  const { ready, projects } = useStore();

  const inProgressMakes = useMemo(
    () =>
      projects
        .filter(isProjectInProgress)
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
          In progress
        </h1>
        <p className="mt-1 text-sm text-muted">
          {inProgressMakes.length} active make
          {inProgressMakes.length === 1 ? "" : "s"}
        </p>
      </div>

      {inProgressMakes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-sage/30 px-4 py-8 text-center text-sm text-muted">
          No active makes — start a new project or resume a paused one.
        </p>
      ) : (
        <ul className="space-y-2">
          {inProgressMakes.map((project) => (
            <li key={project.id}>
              <InProgressMakeCard project={project} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
