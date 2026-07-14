"use client";

import { SyncPanel } from "@/components/SyncPanel";

export default function SettingsPage() {
  return (
    <div>
      <h1 className="mb-2 font-[family-name:var(--font-fraunces)] text-2xl text-ink animate-fade-up">
        Sync & backup
      </h1>
      <p className="mb-6 max-w-lg text-sm text-muted animate-fade-up-delay-1">
        YarnTime works offline in your browser. Use export/import to move
        between devices, or configure Supabase for cloud sync.
      </p>
      <SyncPanel />
    </div>
  );
}
