"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ProjectForm,
  type PatternReuseSeed,
} from "@/components/ProjectForm";
import { useStore } from "@/context/StoreContext";
import { createId } from "@/lib/id";
import { makeDisplayName, nextMakeNumber } from "@/lib/patternFamily";
import { getPdf } from "@/lib/pdfStore";
import type { ProjectInput } from "@/lib/types";

function NewProjectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromId = searchParams.get("from");
  const { createProject, updateProject, getProject, getFamilyProjects, ready } =
    useStore();
  const [saving, setSaving] = useState(false);
  const [seed, setSeed] = useState<PatternReuseSeed | null>(null);
  const [seedReady, setSeedReady] = useState(!fromId);

  useEffect(() => {
    if (!fromId) {
      setSeed(null);
      setSeedReady(true);
      return;
    }
    if (!ready) return;

    let cancelled = false;
    setSeedReady(false);

    void (async () => {
      const source = getProject(fromId);
      if (!source) {
        if (!cancelled) {
          setSeed(null);
          setSeedReady(true);
        }
        return;
      }

      let blob: Blob | null = null;
      if (source.patternPdfName) {
        try {
          const record = await getPdf(source.id);
          blob = record?.blob ?? null;
        } catch {
          blob = null;
        }
      }

      const family = source.patternFamilyId
        ? getFamilyProjects(source.patternFamilyId)
        : [source];
      const makeNumber = nextMakeNumber(family);
      const nameHint = makeDisplayName(source.name, makeNumber);

      if (cancelled) return;
      setSeed({
        nameHint,
        craftType: source.craftType,
        patternUrl: source.patternUrl,
        patternPdfName: source.patternPdfName,
        patternPdfBlob: blob,
        sourceName: source.name,
        sourceProjectId: source.id,
        patternFamilyId: source.patternFamilyId,
      });
      setSeedReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [fromId, ready, getProject, getFamilyProjects]);

  async function handleSubmit(input: ProjectInput) {
    setSaving(true);
    try {
      let payload: ProjectInput = { ...input };

      if (seed && fromId) {
        let familyId = seed.patternFamilyId;
        if (!familyId) {
          familyId = createId();
          await updateProject(fromId, { patternFamilyId: familyId });
        }
        payload = { ...payload, patternFamilyId: familyId };
      }

      const project = await createProject(payload);
      router.push(`/projects/${project.id}`);
    } finally {
      setSaving(false);
    }
  }

  if (!ready || !seedReady) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return (
    <div>
      <h1 className="mb-6 font-[family-name:var(--font-fraunces)] text-2xl text-ink animate-fade-up">
        {seed ? "Make again" : "New project"}
      </h1>
      <ProjectForm
        key={fromId ?? "new"}
        patternSeed={seed ?? undefined}
        submitLabel={saving ? "Creating…" : "Create project"}
        allowBackfillSessions
        onSubmit={handleSubmit}
        onCancel={() =>
          router.push(fromId ? `/projects/${fromId}` : "/")
        }
      />
    </div>
  );
}

export default function NewProjectPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <NewProjectInner />
    </Suspense>
  );
}
