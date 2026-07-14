"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { PatternFullscreenViewer } from "@/components/PatternFullscreenViewer";
import { useStore } from "@/context/StoreContext";
import { readPdfFile } from "@/lib/files";
import { MAX_LOCAL_PDF_BYTES } from "@/lib/storage";
import type { Project } from "@/lib/types";

type ViewerState =
  | { kind: "pdf"; src: string; title: string }
  | { kind: "link"; src: string; title: string }
  | null;

export function PatternPanel({ project }: { project: Project }) {
  const { updateProject } = useStore();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState(project.patternUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<ViewerState>(null);

  function saveUrl() {
    void updateProject(project.id, {
      patternUrl: urlDraft.trim() || null,
    });
  }

  async function onFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    setBusy(true);
    try {
      const result = await readPdfFile(file);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      await updateProject(project.id, {
        patternPdfName: result.name,
        patternPdfBlob: result.blob,
      });
    } finally {
      setBusy(false);
    }
  }

  async function clearPdf() {
    const ok = await confirm({
      message: `Remove${project.patternPdfName ? ` “${project.patternPdfName}”` : " this PDF"}? This cannot be undone.`,
      confirmLabel: "Remove",
    });
    if (!ok) return;
    await updateProject(project.id, {
      patternPdfName: null,
      patternPdfData: null,
      patternPdfBlob: null,
    });
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <>
      <section className="stitch-card rounded-2xl p-5 animate-fade-up-delay-2">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Pattern
        </h2>
        <p className="mt-1 text-sm text-muted">
          Add a link and/or upload a PDF. Tap a preview to view full screen.{" "}
          <Link
            href={`/projects/new?from=${project.id}`}
            className="font-medium text-sage-deep underline-offset-2 hover:underline"
          >
            Make this pattern again
          </Link>{" "}
          as a new project with fresh timers.
        </p>

        <div className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-moss">
            Pattern URL
            <div className="mt-1.5 flex gap-2">
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://…"
                className="w-full rounded-xl border border-sage/25 bg-white/70 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={saveUrl}
                className="btn-secondary shrink-0 rounded-xl px-3 py-2 text-sm font-medium"
              >
                Save
              </button>
            </div>
          </label>

          {project.patternUrl && (
            <button
              type="button"
              onClick={() =>
                setViewer({
                  kind: "link",
                  src: project.patternUrl!,
                  title: "Linked pattern",
                })
              }
              className="group relative block w-full overflow-hidden rounded-xl border border-sage/20 bg-wool/50 text-left"
            >
              <div className="flex items-center justify-between gap-2 border-b border-sage/15 px-3 py-2">
                <p className="truncate text-xs font-medium text-moss">
                  Linked pattern
                </p>
                <span className="shrink-0 text-xs font-medium text-sage-deep">
                  Full screen
                </span>
              </div>
              <div className="pointer-events-none relative h-40 overflow-hidden bg-white sm:h-52">
                <iframe
                  title="Linked pattern preview"
                  src={project.patternUrl}
                  className="h-[200%] w-[200%] origin-top-left scale-50 bg-white"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  referrerPolicy="no-referrer"
                  tabIndex={-1}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-3 text-center text-xs font-medium text-cream drop-shadow">
                  Tap to open full screen
                </span>
              </div>
            </button>
          )}
        </div>

        <div className="mt-5 border-t border-sage/15 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-moss">PDF pattern</p>
              <p className="mt-1 text-xs text-muted">
                Stored on this device (IndexedDB). Max ~
                {Math.round(MAX_LOCAL_PDF_BYTES / 1024 / 1024)}MB.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="btn-secondary rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-60"
              >
                {busy
                  ? "Uploading…"
                  : project.patternPdfData
                    ? "Replace PDF"
                    : "Choose PDF"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
              {project.patternPdfData && (
                <button
                  type="button"
                  onClick={() => void clearPdf()}
                  className="text-sm text-danger/80 hover:text-danger"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}

          {project.patternPdfData && (
            <button
              type="button"
              onClick={() =>
                setViewer({
                  kind: "pdf",
                  src: project.patternPdfData!,
                  title: project.patternPdfName ?? "Pattern PDF",
                })
              }
              className="group relative mt-4 block w-full overflow-hidden rounded-xl border border-sage/20 bg-wool/50 text-left"
            >
              <div className="flex items-center justify-between gap-2 border-b border-sage/15 px-3 py-2">
                <p className="truncate text-xs font-medium text-moss">
                  {project.patternPdfName ?? "Pattern PDF"}
                </p>
                <span className="shrink-0 text-xs font-medium text-sage-deep">
                  Full screen
                </span>
              </div>
              <div className="pointer-events-none relative h-48 overflow-hidden bg-white sm:h-56">
                <iframe
                  title={`${project.patternPdfName ?? "Pattern PDF"} preview`}
                  src={project.patternPdfData}
                  className="h-full w-full bg-white"
                  tabIndex={-1}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-3 text-center text-xs font-medium text-cream drop-shadow">
                  Tap to open full screen
                </span>
              </div>
            </button>
          )}
        </div>
      </section>

      {viewer && (
        <PatternFullscreenViewer
          kind={viewer.kind}
          src={viewer.src}
          title={viewer.title}
          onClose={() => setViewer(null)}
        />
      )}
    </>
  );
}
