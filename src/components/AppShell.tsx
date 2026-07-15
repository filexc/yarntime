"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ActiveSessionBar } from "@/components/ActiveSessionBar";
import { useStore } from "@/context/StoreContext";

const NAV = [
  {
    href: "/",
    label: "Patterns",
    match: (path: string) =>
      path === "/" ||
      path.startsWith("/patterns") ||
      path.startsWith("/folders") ||
      path.startsWith("/projects") ||
      path.startsWith("/completed") ||
      path.startsWith("/in-progress") ||
      path.startsWith("/todo"),
  },
  {
    href: "/insights",
    label: "Insights",
    match: (path: string) => path.startsWith("/insights"),
  },
  {
    href: "/settings",
    label: "Settings",
    match: (path: string) => path.startsWith("/settings"),
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { syncMode, ready, activeTimers } = useStore();
  const hasActiveSession = Object.values(activeTimers).some(
    (t) => t.state === "running" || t.state === "paused",
  );

  return (
    <div
      className={`relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 sm:px-6 ${
        hasActiveSession ? "pb-28" : "pb-10"
      }`}
    >
      <header className="-mx-4 border-b border-sage/15 bg-cream px-4 pt-[env(safe-area-inset-top,0px)] sm:-mx-6 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-3 sm:h-16">
          {/* Native anchors — no client router (iOS PWA was requiring a second tap). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="min-w-0 shrink">
            <p className="font-[family-name:var(--font-fraunces)] text-2xl leading-none tracking-tight text-ink sm:text-[1.75rem]">
              YarnTime
            </p>
          </a>
          <nav
            className="flex shrink-0 items-center gap-0.5 text-sm sm:gap-1"
            aria-label="Main"
          >
            {NAV.map((item) => {
              const active = item.match(pathname);
              return (
                /* eslint-disable-next-line @next/next/no-html-link-for-pages */
                <a
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-2.5 py-2.5 sm:px-3 ${
                    active
                      ? "bg-mist/80 font-medium text-moss"
                      : "text-moss"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      {ready && syncMode === "local" && pathname.startsWith("/settings") && (
        <div className="mt-4 rounded-xl border border-sage/20 bg-card/80 px-3 py-2 text-xs text-muted">
          Local mode — data stays on this device until you export or enable
          Supabase.
        </div>
      )}

      <main className="mt-5 flex-1 sm:mt-6">{children}</main>
      <ActiveSessionBar />
    </div>
  );
}
