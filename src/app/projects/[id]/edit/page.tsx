"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ProjectForm } from "@/components/ProjectForm";
import { useStore } from "@/context/StoreContext";
import type { ProjectInput } from "@/lib/types";

export default function EditProjectPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const { ready, getProject, updateProject } = useStore();
  const [saving, setSaving] = useState(false);

  if (!ready) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const project = getProject(id);

  if (!project) {
    return <p className="text-sm text-muted">Project not found.</p>;
  }

  async function handleSubmit(input: ProjectInput) {
    setSaving(true);
    try {
      await updateProject(id, input);
      router.push(`/projects/${id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="mb-6 font-[family-name:var(--font-fraunces)] text-2xl text-ink animate-fade-up">
        Edit project
      </h1>
      <ProjectForm
        initial={project}
        submitLabel={saving ? "Saving…" : "Save changes"}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/projects/${id}`)}
      />
    </div>
  );
}
