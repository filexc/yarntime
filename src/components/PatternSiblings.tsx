"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatDurationLong } from "@/lib/format";
import { makeNumbersById, sortMakesByOrder } from "@/lib/patternFamily";
import type { Project } from "@/lib/types";

export function PatternSiblings({ project }: { project: Project }) {
  const { getFamilyProjects, getTotalMsForProject } = useStore();

  if (!project.patternFamilyId) return null;

  const family = getFamilyProjects(project.patternFamilyId);
  if (family.length < 2) return null;

  const makeNo = makeNumbersById(family);
  const siblings = sortMakesByOrder(family).filter((p) => p.id !== project.id);
  const thisMake = makeNo.get(project.id);

  const familyTotal = family.reduce(
    (sum, p) => sum + getTotalMsForProject(p.id),
    0,
  );

  return (
    <section className="stitch-card rounded-2xl p-5 animate-fade-up">
      <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
        Other makes of this pattern
      </h2>
      <p className="mt-1 text-sm text-muted">
        You&apos;re on make {thisMake} of {family.length}
        {familyTotal > 0 ? ` · ${formatDurationLong(familyTotal)} total` : ""}
      </p>
      <ul className="mt-4 space-y-2">
        {siblings.map((sib) => {
          const ms = getTotalMsForProject(sib.id);
          const n = makeNo.get(sib.id);
          return (
            <li key={sib.id}>
              <Link
                href={`/projects/${sib.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-sage/15 bg-white/50 px-3 py-2.5 text-sm hover:border-sage/30"
              >
                <span className="min-w-0 truncate font-medium text-ink">
                  Make {n}
                  {sib.name ? ` · ${sib.name}` : ""}
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {ms > 0 ? formatDurationLong(ms) : "0m"}
                  {sib.completedAt
                    ? ` · ${formatDate(sib.completedAt)}`
                    : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
