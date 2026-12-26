"use client";

import { useEffect } from "react";
import { isNative } from "@/lib/native";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || isNative()) return;
    // This runs after hydration, usually later than the window load event,
    // so waiting for that event could mean never registering.
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app works without it, only not offline.
    });
  }, []);

  return null;
}
