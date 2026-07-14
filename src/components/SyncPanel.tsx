"use client";

import { useRef, useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useStore } from "@/context/StoreContext";

export function SyncPanel() {
  const { exportBackup, importBackup, syncMode, supabaseReady, projects, sessions } =
    useStore();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function downloadBackup() {
    setBusy(true);
    setError(null);
    try {
      const json = await exportBackup();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `yarntime-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Backup downloaded (includes pattern PDFs).");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed.");
      setMessage(null);
    } finally {
      setBusy(false);
    }
  }

  async function onImportFile(file: File | undefined) {
    if (!file) return;
    const ok = await confirm({
      title: "Replace all data?",
      message:
        "Importing this backup will replace all projects and sessions on this device. This cannot be undone.",
      confirmLabel: "Import",
    });
    if (!ok) {
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      await importBackup(text);
      setMessage("Backup imported. Your projects are updated.");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed.");
      setMessage(null);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function copyExport() {
    setBusy(true);
    try {
      const json = await exportBackup();
      await navigator.clipboard.writeText(json);
      setMessage("Backup JSON copied to clipboard.");
      setError(null);
    } catch {
      setError("Could not copy — use Download instead.");
      setMessage(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <section className="stitch-card rounded-2xl p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-ink">
          Sync status
        </h2>
        <p className="mt-2 text-sm text-muted">
          Mode:{" "}
          <span className="font-medium text-moss">
            {syncMode === "supabase" ? "Supabase cloud" : "Local storage"}
          </span>
        </p>
        <p className="mt-1 text-sm text-muted">
          {projects.length} project{projects.length === 1 ? "" : "s"} ·{" "}
          {sessions.length} session{sessions.length === 1 ? "" : "s"}
        </p>
        <p className="mt-3 text-sm text-muted">
          Pattern PDFs are kept in IndexedDB on this device (up to ~40MB each)
          so backups and the rest of your data stay snappy in local storage.
        </p>
        {supabaseReady ? (
          <p className="mt-3 rounded-xl bg-mist/70 px-3 py-2 text-sm text-moss">
            Supabase env vars detected. Sign-in and live sync hooks are ready —
            run the SQL in <code className="text-xs">supabase/schema.sql</code>{" "}
            and use export/import or extend the client sync as you grow.
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Add <code className="text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to
            enable multi-device cloud sync. See the README for setup.
          </p>
        )}
      </section>

      <section className="stitch-card rounded-2xl p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-ink">
          Export / import
        </h2>
        <p className="mt-2 text-sm text-muted">
          Move data between devices without Supabase: export on one phone or
          computer, import on another. Large PDFs are included in the backup
          file.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void downloadBackup()}
            className="btn-primary rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {busy ? "Working…" : "Download backup"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void copyExport()}
            className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            Copy JSON
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void onImportFile(e.target.files?.[0])}
          />
        </div>
        {message && (
          <p className="mt-3 text-sm text-sage-deep">{message}</p>
        )}
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </section>
    </div>
  );
}
