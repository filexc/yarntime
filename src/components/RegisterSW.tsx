"use client";

import { useEffect } from "react";

/**
 * Clear any installed service worker. A stale SW was keeping an old shell that
 * intercepted taps (status-bar overlay). Re-enable only after PWA caching is
 * reworked carefully.
 */
export function RegisterSW() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    void (async () => {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith("yarntime-"))
              .map((k) => caches.delete(k)),
          );
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  return null;
}
