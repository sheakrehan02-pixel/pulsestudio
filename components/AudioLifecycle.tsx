"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { preloadAudio, stopAllAudio } from "@/lib/audio";

export default function AudioLifecycle() {
  const pathname = usePathname();

  useEffect(() => {
    const unlock = () => preloadAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    stopAllAudio();
  }, [pathname]);

  useEffect(() => {
    const onHide = () => stopAllAudio();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAllAudio();
    });
    return () => {
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  return null;
}
