"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useStore } from "@/context/StoreContext";
import {
  ALL_FOLDER_ID,
  UNSORTED_FOLDER_ID,
  isSystemFolderId,
  listPatternSummaries,
  patternsForFolderView,
} from "@/lib/folders";
import { craftLabel } from "@/lib/format";

export default function FolderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const confirm = useConfirm();
  const {
    ready,
    folders,
    projects,
    renameFolder,
    deleteFolder,
    togglePatternInFolder,
  } = useStore();

  const [picking, setPicking] = useState(false);
  const system = isSystemFolderId(id);
  const folder = folders.find((f) => f.id === id);

  const patterns = useMemo(
    () => (ready ? patternsForFolderView(projects, folders, id) : []),
    [ready, projects, folders, id],
  );

  const addable = useMemo(() => {
    if (system || !folder) return [];
    const all = listPatternSummaries(projects);
    const have = new Set(folder.patternKeys);
    return all.filter((p) => !have.has(p.key));
  }, [system, folder, projects]);

  const title =
    id === ALL_FOLDER_ID
      ? "All patterns"
      : id === UNSORTED_FOLDER_ID
        ? "Unsorted"
        : (folder?.name ?? "Folder");

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  if (!system && !folder) {
    return (
      <div className="py-12 text-center">
        <p className="text-ink">Folder not found</p>
        <Link
          href="/"
          className="mt-3 inline-block text-sm text-sage-deep underline"
        >
          Back to patterns
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-sm text-sage-deep">
          ← Patterns
        </Link>
        <h1 className="mt-2 font-[family-name:var(--font-fraunces)] text-3xl text-ink">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {patterns.length} pattern{patterns.length === 1 ? "" : "s"}
          {id === UNSORTED_FOLDER_ID
            ? " · not in any custom folder"
            : ""}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {!system && folder && (
          <>
            <button
              type="button"
              className="btn-secondary rounded-xl px-3 py-2 text-sm"
              onClick={() => setPicking((v) => !v)}
            >
              {picking ? "Done" : "Add patterns"}
            </button>
            <button
              type="button"
              className="btn-secondary rounded-xl px-3 py-2 text-sm"
              onClick={() => {
                const name = window.prompt("Rename folder", folder.name);
                if (name?.trim()) renameFolder(folder.id, name.trim());
              }}
            >
              Rename
            </button>
            <button
              type="button"
              className="rounded-xl px-3 py-2 text-sm text-danger"
              onClick={async () => {
                const ok = await confirm({
                  message: `Delete folder “${folder.name}”? Patterns stay — only the folder is removed.`,
                });
                if (!ok) return;
                deleteFolder(folder.id);
                router.push("/");
              }}
            >
              Delete folder
            </button>
          </>
        )}
      </div>

      {picking && !system && folder && (
        <section className="stitch-card space-y-2 rounded-2xl p-4">
          <p className="text-sm font-medium text-moss">Add existing patterns</p>
          <p className="text-xs text-muted">
            Tap a pattern to add it to this folder. Patterns can be in multiple
            folders.
          </p>
          {addable.length === 0 ? (
            <p className="py-3 text-sm text-muted">
              Every pattern is already in this folder.
            </p>
          ) : (
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {addable.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    onClick={() => togglePatternInFolder(p.key, folder.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-mist/50"
                  >
                    <span className="min-w-0 truncate font-medium text-ink">
                      {p.title}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {craftLabel(p.craft)} · {p.count}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {patterns.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-sage/30 px-4 py-8 text-center text-sm text-muted">
          {id === UNSORTED_FOLDER_ID
            ? "All of your patterns are in a folder."
            : system
              ? "No patterns yet."
              : "No patterns in this folder yet. Tap Add patterns to pick from your list."}
        </p>
      ) : (
        <ul className="space-y-2">
          {patterns.map((p) => (
            <li key={p.key}>
              <div className="stitch-card flex items-center gap-2 rounded-2xl p-4">
                <Link
                  href={`/patterns/${encodeURIComponent(p.key)}`}
                  className="min-w-0 flex-1"
                >
                  <p className="font-medium text-ink">{p.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {craftLabel(p.craft)} · {p.count} make
                    {p.count === 1 ? "" : "s"}
                  </p>
                </Link>
                {!system && folder && (
                  <button
                    type="button"
                    onClick={() => togglePatternInFolder(p.key, folder.id)}
                    className="shrink-0 text-xs text-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
