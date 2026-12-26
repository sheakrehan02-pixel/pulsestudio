"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { preloadAudio, stopAllAudio, unlockAudio } from "@/lib/audio";
import { startNative } from "@/lib/native";

export default function AudioLifecycle() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    const unlock = () => {
      void unlockAudio();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    window.addEventListener("touchstart", unlock);
    startNative();
    preloadAudio();
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  useEffect(() => {
    if (previousPath.current && previousPath.current !== pathname) {
      stopAllAudio();
    }
    previousPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const onHide = () => stopAllAudio();
    const onVisibility = () => {
      if (document.hidden) stopAllAudio();
    };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
