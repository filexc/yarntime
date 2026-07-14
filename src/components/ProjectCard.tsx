"use client";

import Link from "next/link";
import { craftLabel, formatDurationLong } from "@/lib/format";
import type { Project } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

type Props = {
  project: Project;
  totalMs: number;
  isTiming: boolean;
  index: number;
};

export function ProjectCard({ project, totalMs, isTiming, index }: Props) {
  const delayClass =
    index === 0
      ? "animate-fade-up"
      : index === 1
        ? "animate-fade-up-delay-1"
        : "animate-fade-up-delay-2";

  return (
    <Link
      href={`/projects/${project.id}`}
      className={`stitch-card block rounded-2xl p-4 sm:p-5 ${delayClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-ink truncate">
            {project.name}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {craftLabel(project.craftType)}
            {` · ${project.progress}%`}
            {totalMs > 0 ? ` · ${formatDurationLong(totalMs)} logged` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <StatusBadge status={project.status} />
          {isTiming && (
            <span className="animate-tick text-xs font-medium text-sage-deep">
              ● timing
            </span>
          )}
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mist/80">
        <div
          className="h-full rounded-full bg-sage transition-[width] duration-300"
          style={{ width: `${project.progress}%` }}
        />
      </div>
      {(project.patternUrl || project.patternPdfData) && (
        <p className="mt-3 text-xs text-sage-deep/80">Pattern attached</p>
      )}
    </Link>
  );
}
