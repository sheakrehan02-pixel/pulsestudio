"use client";

import { useEffect, useRef, useCallback } from "react";
import { recordLabSession } from "./sessionProgress";
import type { LabId } from "./labs";

/** Time stops counting this long after the last tap, so an open tab earns nothing. */
const IDLE_MS = 60_000;

export function useLabSession(labId: LabId) {
  const activityRef = useRef(0);
  const activeMs = useRef(0);
  const lastAction = useRef(0);

  const recordActivity = useCallback((count = 1) => {
    activityRef.current += count;
    lastAction.current = Date.now();
  }, []);

  useEffect(() => {
    const startedAt = Date.now();
    activityRef.current = 0;
    activeMs.current = 0;
    lastAction.current = startedAt;
    let previous = startedAt;
    const tick = () => {
      const now = Date.now();
      if (!document.hidden && now - lastAction.current < IDLE_MS) activeMs.current += Math.min(now - previous, 2000);
      previous = now;
    };
    const timer = setInterval(tick, 1000);
    return () => {
      clearInterval(timer);
      tick();
      const durationMs = activeMs.current;
      const activity = activityRef.current;
      if (activity === 0) return;
      const xpEarned = Math.min(30, Math.floor(activity / 2) + Math.floor(durationMs / 60000) * 5);
      recordLabSession({ labId, startedAt, durationMs, activityCount: activity, xpEarned });
    };
  }, [labId]);

  return { recordActivity };
}
