"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  type AssessmentQuestion,
  type SkillScores,
  computeScoresFromAnswers,
} from "@/lib/assessment";
import {
  playClickSound,
  playPianoNote,
  playSuccessSound,
  playErrorSound,
  playEvents,
  stopAllAudio,
  waitForAudio,
  getPlaybackGeneration,
} from "@/lib/audio";

const MEMORY_NOTES = [
  { label: "C", freq: 261.63 },
  { label: "D", freq: 293.66 },
  { label: "E", freq: 329.63 },
  { label: "F", freq: 349.23 },
  { label: "G", freq: 392 },
  { label: "A", freq: 440 },
];
import { tapProps } from "@/lib/tapProps";
import { buzz } from "@/lib/native";

interface AssessmentRunnerProps {
  questions: AssessmentQuestion[];
  title: string;
  subtitle: string;
  onComplete: (scores: Partial<SkillScores>, answers: Record<string, { correct: boolean; accuracy?: number }>) => void;
}

export default function AssessmentRunner({
  questions,
  title,
  subtitle,
  onComplete,
}: AssessmentRunnerProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { correct: boolean; accuracy?: number }>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rhythmTaps, setRhythmTaps] = useState<number[]>([]);
  const [memoryInput, setMemoryInput] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const answered = useRef(false);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const q = questions[step];
  const progress = ((step + 1) / questions.length) * 100;

  const advance = useCallback(
    (answer: { correct: boolean; accuracy?: number }) => {
      if (!q) return;
      const next = { ...answers, [q.id]: answer };
      setAnswers(next);
      setSelected(null);
      setFeedback(null);
      setRhythmTaps([]);
      setMemoryInput([]);
      setHeard(false);
      setNowPlaying(null);
      setPlaying(false);
      answered.current = false;

      if (step + 1 >= questions.length) {
        const result = computeScoresFromAnswers(questions, next);
        onComplete(result.scores, next);
      } else {
        setStep((s) => s + 1);
      }
    },
    [q, answers, step, questions, onComplete]
  );

  const playQuestionAudio = useCallback(async () => {
    if (!q) return;
    stopAllAudio();
    const generation = getPlaybackGeneration();
    const current = () => generation === getPlaybackGeneration();
    setPlaying(true);
    setMemoryInput([]);

    if (q.type === "clips") {
      const clips = q.clips ?? [];
      for (let i = 0; i < clips.length; i++) {
        setNowPlaying(i);
        await playEvents(clips[i]!.events);
        if (!current()) return;
        await waitForAudio((clips[i]!.length + 0.45) * 1000);
        if (!current()) return;
      }
    } else if (q.type === "memory-sequence") {
      const { notes } = q.meta as { notes: number[] };
      await playEvents(notes.map((n, i) => ({ at: i * 0.6, sound: { kind: "piano", freq: MEMORY_NOTES[n]!.freq, dur: 0.6 } })));
      if (!current()) return;
      await waitForAudio(notes.length * 600 + 150);
      if (!current()) return;
    } else {
      const { bpm } = q.meta as { bpm: number };
      await playEvents(Array.from({ length: 6 }, (_, i) => ({ at: (i * 60) / bpm, sound: { kind: "click" } })));
      if (!current()) return;
      await waitForAudio((6 * 60000) / bpm);
      if (!current()) return;
    }
    setNowPlaying(null);
    setPlaying(false);
    setHeard(true);
  }, [q]);

  /** One answer per question, however fast someone clicks. */
  const settle = (answer: { correct: boolean; accuracy?: number }, message: string) => {
    if (answered.current) return;
    answered.current = true;
    setFeedback(message);
    buzz(answer.correct ? "right" : "wrong");
    answer.correct ? void playSuccessSound() : void playErrorSound();
    setTimeout(() => advance(answer), 1300);
  };

  const handleChoice = (index: number) => {
    if (!q || !heard || answered.current) return;
    stopAllAudio();
    setPlaying(false);
    setNowPlaying(null);
    setSelected(index);
    const correct = index === q.correctIndex;
    settle({ correct }, correct ? "Correct." : `Not this time. It was: ${q.options?.[q.correctIndex ?? 0]}.`);
  };

  const handleRhythmTap = () => {
    if (!q || !heard || answered.current) return;
    const taps = [...rhythmTaps, performance.now()];
    setRhythmTaps(taps);
    void playClickSound(700, 0.05);
    if (taps.length < 8) return;
    const target = 60000 / (q.meta as { bpm: number }).bpm;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]!);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    // Judge the pulse and its steadiness. An average alone would pass uneven taps.
    const drift = Math.abs(mean - target) / target;
    const wobble = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / (gaps.length - 1)) / target;
    const correct = drift < 0.08 && wobble < 0.12;
    const message = correct
      ? "Steady, and at the right speed."
      : drift >= 0.08
        ? `You were ${mean < target ? "faster" : "slower"} than the beat.`
        : "Right speed, but the gaps were uneven.";
    settle({ correct, accuracy: Math.max(0, 1 - drift - wobble) }, message);
  };

  const handleMemoryTap = (index: number) => {
    if (!q || !heard || playing || answered.current) return;
    const { notes } = q.meta as { notes: number[] };
    void playPianoNote(MEMORY_NOTES[index]!.freq, 0.3);
    const next = [...memoryInput, index];
    setMemoryInput(next);
    if (next.length < notes.length) return;
    const correct = next.every((n, i) => n === notes[i]);
    settle({ correct }, correct ? "Every note right." : `It was ${notes.map((n) => MEMORY_NOTES[n]!.label).join(" ")}.`);
  };

  if (!q) return null;

  return (
    <div className="parchment-page flex min-h-screen flex-col pb-24">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-2xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
          {title}
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>{subtitle}</p>

        <div className="mt-4 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-surface)" }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: "var(--brass)" }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
          Question {step + 1} of {questions.length}
        </p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="w-full max-w-md space-y-6"
          >
            <p className="text-lg text-center font-medium" style={{ color: "var(--text-primary)" }}>
              {q.prompt}
            </p>

            {q.type !== "rhythm-tap" && q.type !== "memory-sequence" && (
              <motion.button
                onClick={() => void playQuestionAudio()}
                disabled={playing}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-3 rounded-xl font-medium"
                style={{
                  background: "var(--ink)",
                  color: "var(--paper)",
                  border: "1px solid var(--border-warm)",
                }}
              >
                {playing ? ((q.clips?.length ?? 1) > 1 ? `Playing clip ${(nowPlaying ?? 0) + 1} of ${q.clips!.length}` : "Playing") : heard ? "Play again" : "Play"}
              </motion.button>
            )}

            {q.type === "rhythm-tap" && (
              <>
                <motion.button
                  onClick={() => void playQuestionAudio()}
                  disabled={playing}
                  className="w-full py-3 rounded-xl text-sm font-medium"
                  style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                >
                  {playing ? "Listen" : heard ? "Hear it again" : "Hear the beat first"}
                </motion.button>
                <motion.button
                  {...tapProps(handleRhythmTap)}
                  whileTap={{ scale: 0.92 }}
                  className="w-full py-8 rounded-2xl text-2xl font-bold text-white"
                  style={{ background: "var(--ink)", color: "var(--paper)" }}
                >
                  {heard ? `Tap (${rhythmTaps.length} of 8)` : "Listen first"}
                </motion.button>
              </>
            )}

            {q.type === "memory-sequence" && (
              <>
                <motion.button
                  onClick={() => void playQuestionAudio()}
                  disabled={playing}
                  className="w-full py-3 rounded-xl text-sm font-medium mb-2"
                  style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                >
                  {playing ? "Listen" : heard ? "Play it again" : "Play the melody"}
                </motion.button>
                {/* The first note is given, so this tests memory for the tune and not perfect pitch. */}
                <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>
                  It starts on {MEMORY_NOTES[(q.meta as { startsOn: number }).startsOn]!.label}. You have entered {memoryInput.length} of {(q.meta as { notes: number[] }).notes.length}.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {MEMORY_NOTES.map(({ label }, i) => (
                    <motion.button
                      key={label}
                      onClick={() => handleMemoryTap(i)}
                      whileTap={{ scale: 0.95 }}
                      className="py-4 rounded-xl font-bold"
                      style={{ background: "var(--bg-elevated)", color: "var(--text-primary)" }}
                    >
                      {label}
                    </motion.button>
                  ))}
                </div>
              </>
            )}

            {q.options && q.type !== "memory-sequence" && q.type !== "rhythm-tap" && (
              <div className="space-y-2">
                {q.options.map((opt, i) => (
                  <motion.button
                    key={opt}
                    onClick={() => handleChoice(i)}
                    disabled={!heard}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-4 px-5 rounded-xl text-left font-medium transition-all"
                    style={{
                      background:
                        selected === i
                          ? "var(--accent-teal-soft)"
                          : "var(--bg-elevated)",
                      border: `1px solid ${selected === i ? "var(--accent-teal)" : "var(--border-subtle)"}`,
                      color: "var(--text-primary)",
                      opacity: heard ? 1 : 0.5,
                    }}
                  >
                    {opt}
                  </motion.button>
                ))}
              </div>
            )}

            {feedback && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                role="status"
                className="text-center text-sm font-medium"
                style={{ color: "var(--ink)" }}
              >
                {feedback}
              </motion.p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function AssessmentResults({
  scores,
  onContinue,
  isWeekly = false,
  delta,
}: {
  scores: SkillScores;
  onContinue: () => void;
  isWeekly?: boolean;
  delta?: Partial<SkillScores>;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 pb-24">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full space-y-6 text-center"
      >
        <h1 className="text-3xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
          {isWeekly ? "Weekly check" : "Your Skill Profile"}
        </h1>
        <p style={{ color: "var(--text-secondary)" }}>
          {isWeekly
            ? "A short quiz moves around from week to week. Look at the trend, not one number."
            : "A first estimate from two questions per area. It sharpens as you practise."}
        </p>

        <div className="space-y-3 text-left">
          {(Object.entries(scores) as [keyof SkillScores, number][]).map(([domain, score]) => (
            <div key={domain} className="flex items-center gap-3">
              <span className="text-xs w-20 capitalize" style={{ color: "var(--text-muted)" }}>
                {domain}
              </span>
              <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-surface)" }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  className="h-full rounded-full"
                  style={{ background: "var(--accent-teal)" }}
                />
              </div>
              <span className="text-sm font-semibold w-12 text-right" style={{ color: "var(--accent-teal)" }}>
                {score}
                {delta?.[domain] != null && (
                  <span className="text-xs ml-1" style={{ color: delta[domain]! >= 0 ? "var(--accent-teal)" : "var(--accent-coral)" }}>
                    {delta[domain]! >= 0 ? "+" : ""}{delta[domain]}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>

        <motion.button
          onClick={onContinue}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="w-full py-4 rounded-full text-lg font-semibold text-white"
          style={{
            background: "var(--ink)",
            boxShadow: "0 4px 24px rgba(90, 154, 142, 0.35)",
          }}
        >
          {isWeekly ? "Back to Progress" : "See Recommended Labs"}
        </motion.button>
      </motion.div>
    </div>
  );
}
