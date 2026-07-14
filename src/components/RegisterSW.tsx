"use client";

import { useEffect } from "react";

/** Registers the service worker so YarnTime can be installed as a PWA. */
export function RegisterSW() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    // Only register in production (HTTPS / installed hosts). Localhost also works for testing.
    const ready =
      window.location.hostname === "localhost" ||
      window.location.protocol === "https:";
    if (!ready) return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore registration failures (private mode, etc.)
    });
  }, []);

  return null;
}
