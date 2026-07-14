"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useStore } from "@/context/StoreContext";

const NAV = [
  { href: "/", label: "Projects", match: (path: string) => path === "/" },
  {
    href: "/insights",
    label: "Insights",
    match: (path: string) => path.startsWith("/insights"),
  },
  {
    href: "/settings",
    label: "Sync",
    match: (path: string) => path.startsWith("/settings"),
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { syncMode, ready } = useStore();

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-10 sm:px-6">
      <header className="sticky top-0 z-40 -mx-4 border-b border-sage/15 bg-cream/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-3 sm:h-16">
          <Link href="/" className="min-w-0 shrink">
            <p className="font-[family-name:var(--font-fraunces)] text-2xl leading-none tracking-tight text-ink sm:text-[1.75rem]">
              YarnTime
            </p>
          </Link>
          <nav
            className="flex shrink-0 items-center gap-0.5 text-sm sm:gap-1"
            aria-label="Main"
          >
            {NAV.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-2.5 py-2 transition sm:px-3 ${
                    active
                      ? "bg-mist/80 font-medium text-moss"
                      : "text-moss hover:bg-mist/70"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {ready && syncMode === "local" && (
        <div className="mt-4 rounded-xl border border-sage/20 bg-white/40 px-3 py-2 text-xs text-muted">
          Local mode — data stays on this device.{" "}
          <Link
            href="/settings"
            className="text-sage-deep underline-offset-2 hover:underline"
          >
            Export or enable Supabase
          </Link>{" "}
          for multi-device sync.
        </div>
      )}

      <main className="mt-5 flex-1 sm:mt-6">{children}</main>
    </div>
  );
}
