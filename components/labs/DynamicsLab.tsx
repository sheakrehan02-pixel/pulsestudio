"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playDynamicNote, playEvents, stopAllAudio } from "@/lib/audio";
import { useLabActivity } from "@/components/LabSessionContext";
import { useQuizTally } from "@/lib/useQuizTally";
import type { Lab } from "@/lib/labs";

// Each step is about 4.4 dB louder than the one before.
const LEVELS = [
  { id: "pp", gain: 0.07, desc: "pianissimo, very soft" },
  { id: "p", gain: 0.117, desc: "piano, soft" },
  { id: "mp", gain: 0.195, desc: "mezzo-piano, a little soft" },
  { id: "mf", gain: 0.324, desc: "mezzo-forte, a little loud" },
  { id: "f", gain: 0.54, desc: "forte, loud" },
  { id: "ff", gain: 0.9, desc: "fortissimo, very loud" },
];
const REFERENCE = 3; // mf
const A4 = 440;
const ROUNDS = 5;
type Mode = "explore" | "shape" | "quiz";
const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "Levels" },
  { id: "shape", label: "Swell and fade" },
  { id: "quiz", label: "Quiz" },
];

const struck = (gain: number, at = 0) => ({ at, sound: { kind: "piano", freq: A4, gain, dur: 1.2 } });

export default function DynamicsLab({ lab }: { lab: Lab }) {
  const recordActivity = useLabActivity();
  const tally = useQuizTally("dynamics", ROUNDS);
  const [mode, setMode] = useState<Mode>("explore");
  const [selected, setSelected] = useState(REFERENCE);
  const [target, setTarget] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [right, setRight] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const later = (fn: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      stopAllAudio();
    },
    []
  );

  const playPair = useCallback((level: number) => {
    stopAllAudio();
    void playEvents([struck(LEVELS[REFERENCE]!.gain), struck(LEVELS[level]!.gain, 1.4)]);
  }, []);

  const ask = (nextRound: number) => {
    const others = LEVELS.map((_, i) => i).filter((i) => i !== REFERENCE);
    const next = others[Math.floor(Math.random() * others.length)]!;
    tally.nextQuestion();
    setTarget(next);
    setGuess(null);
    setRound(nextRound);
    later(() => playPair(next), 350);
  };

  const answer = (i: number) => {
    if (guess !== null) return;
    recordActivity?.(1);
    setGuess(i);
    tally.firstTry(i === target);
    if (i === target) setRight((r) => r + 1);
    if (round < ROUNDS) later(() => ask(round + 1), 2200);
  };

  const start = (m: Mode) => {
    stopAllAudio();
    if (timer.current) clearTimeout(timer.current);
    setMode(m);
    if (m === "quiz") {
      setRight(0);
      ask(1);
    }
  };

  const sweep = (from: number, to: number) => {
    recordActivity?.(1);
    stopAllAudio();
    void playDynamicNote(196, from, to, 2.6);
  };

  const off = Math.abs((guess ?? 0) - target);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 pb-24">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <h1 className="font-display text-3xl font-semibold" style={{ color: "var(--text-primary)" }}>{lab.name}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Hear how loud and soft are written</p>
        </div>

        <div className="flex justify-center gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => start(m.id)}
              aria-pressed={mode === m.id}
              className="min-h-11 px-4 py-2 text-sm font-medium"
              style={{
                background: mode === m.id ? "var(--ink)" : "var(--bg-elevated)",
                color: mode === m.id ? "var(--paper)" : "var(--text-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="parchment-card p-6">
          {mode === "explore" && (
            <>
              <div className="flex h-40 items-end gap-2">
                {LEVELS.map((l, i) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      recordActivity?.(1);
                      setSelected(i);
                      stopAllAudio();
                      void playEvents([struck(l.gain)], 0.02);
                    }}
                    aria-label={l.desc}
                    className="flex flex-1 items-end justify-center pb-2 font-display text-lg italic"
                    style={{
                      height: `${30 + i * 14}%`,
                      background: selected === i ? "var(--ink)" : "var(--bg-surface)",
                      color: selected === i ? "var(--paper)" : "var(--text-primary)",
                      border: "1px solid var(--border-warm)",
                    }}
                  >
                    {l.id}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-center text-sm" style={{ color: "var(--text-secondary)" }}>{LEVELS[selected]!.desc}</p>
              <p className="mt-2 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                These are one recorded note at six volumes. On a real piano a loud note also sounds brighter.
              </p>
            </>
          )}

          {mode === "shape" && (
            <div className="space-y-4">
              {[
                { label: "Crescendo", hint: "soft to loud", from: 0.05, to: 0.9, path: "M2 20 L98 4 M2 20 L98 36" },
                { label: "Diminuendo", hint: "loud to soft", from: 0.9, to: 0.03, path: "M2 4 L98 20 M2 36 L98 20" },
              ].map((s) => (
                <button key={s.label} onClick={() => sweep(s.from, s.to)} className="flex w-full items-center gap-4 p-4 text-left" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                  <svg viewBox="0 0 100 40" className="h-10 w-24 shrink-0" aria-hidden="true"><path d={s.path} stroke="var(--ink)" strokeWidth="2" fill="none" /></svg>
                  <span>
                    <span className="block font-semibold" style={{ color: "var(--text-primary)" }}>{s.label}</span>
                    <span className="block text-sm" style={{ color: "var(--text-muted)" }}>{s.hint}</span>
                  </span>
                </button>
              ))}
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                A real piano note can only fade after it is struck. A violin or a voice can swell like this.
              </p>
            </div>
          )}

          {mode === "quiz" && (
            <div className="space-y-4">
              <div className="flex justify-between text-sm" style={{ color: "var(--text-muted)" }}>
                <span>Round {round} of {ROUNDS}</span>
                <span>{right} right</span>
              </div>
              <p className="text-center" style={{ color: "var(--text-primary)" }}>
                The first note is always <em>mf</em>. What is the second?
              </p>
              <button onClick={() => playPair(target)} className="min-h-11 w-full py-3 font-medium" style={{ background: "var(--ink)", color: "var(--paper)" }}>
                Play both again
              </button>
              <div className="grid grid-cols-5 gap-2">
                {LEVELS.map((l, i) =>
                  i === REFERENCE ? null : (
                    <button
                      key={l.id}
                      onClick={() => answer(i)}
                      disabled={guess !== null}
                      className="min-h-11 py-3 font-display text-lg italic"
                      style={{
                        background: guess !== null && i === target ? "var(--accent-teal-soft)" : "var(--bg-surface)",
                        border: `1px solid ${guess === i || (guess !== null && i === target) ? "var(--ink)" : "var(--border-subtle)"}`,
                        color: "var(--text-primary)",
                      }}
                    >
                      {l.id}
                    </button>
                  )
                )}
              </div>
              <p role="status" className="min-h-5 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
                {guess !== null && (off === 0 ? "Right." : `It was ${LEVELS[target]!.id}.${off === 1 || (off === 2 && Math.min(guess, target) < REFERENCE && Math.max(guess, target) > REFERENCE) ? " You were close." : ""}`)}
              </p>
              {round === ROUNDS && guess !== null && (
                <button onClick={() => start("quiz")} className="w-full text-sm underline" style={{ color: "var(--text-secondary)" }}>Play again</button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
