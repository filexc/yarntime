"use client";

import { SyncPanel } from "@/components/SyncPanel";
import { useTheme } from "@/components/ThemeProvider";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-2 font-[family-name:var(--font-fraunces)] text-2xl text-ink animate-fade-up">
          Settings
        </h1>
        <p className="max-w-lg text-sm text-muted animate-fade-up-delay-1">
          Appearance, backups, and optional cloud sync.
        </p>
      </div>

      <section className="stitch-card animate-fade-up rounded-2xl p-5">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-ink">
          Appearance
        </h2>
        <p className="mt-1 text-sm text-muted">
          Switch between light and dark mode.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
              theme === "light" ? "btn-primary" : "btn-secondary"
            }`}
          >
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
              theme === "dark" ? "btn-primary" : "btn-secondary"
            }`}
          >
            Dark
          </button>
        </div>
      </section>

      <div>
        <h2 className="mb-2 font-[family-name:var(--font-fraunces)] text-xl text-ink">
          Sync & backup
        </h2>
        <p className="mb-4 max-w-lg text-sm text-muted">
          YarnTime works offline in your browser. Use export/import to move
          between devices, or configure Supabase for cloud sync.
        </p>
        <SyncPanel />
      </div>
    </div>
  );
}
