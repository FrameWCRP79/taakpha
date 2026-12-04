"use client";

import { useEffect } from "react";

/** Registers the service worker so the app opens offline and can be installed to the home screen. */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => {
      /* offline support is a bonus; the app works without it */
    });
  }, []);
  return null;
}
