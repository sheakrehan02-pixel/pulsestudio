"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // This runs after hydration, usually later than the window load event,
    // so waiting for that event could mean never registering.
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app works without it, only not offline.
    });
  }, []);

  return null;
}
