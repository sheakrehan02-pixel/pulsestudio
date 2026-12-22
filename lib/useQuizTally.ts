"use client";

import { useCallback, useRef } from "react";
import { recordLabQuizScore } from "./sessionProgress";
import type { LabId } from "./labs";

/**
 * Counts first tries and saves the percentage right after every block of questions.
 * Before this, labs only counted right answers, so everyone who kept clicking scored 90 or more.
 */
export function useQuizTally(labId: LabId, block = 5) {
  const rounds = useRef<boolean[]>([]);
  const open = useRef(true);

  const nextQuestion = useCallback(() => {
    open.current = true;
  }, []);

  const firstTry = useCallback(
    (correct: boolean) => {
      if (!open.current) return;
      open.current = false;
      rounds.current.push(correct);
      if (rounds.current.length === block) {
        recordLabQuizScore(labId, (100 * rounds.current.filter(Boolean).length) / block);
        rounds.current = [];
      }
    },
    [labId, block]
  );

  return { nextQuestion, firstTry };
}
