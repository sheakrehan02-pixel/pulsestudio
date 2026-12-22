"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { heardTime, loadClicks, playClickSound, scheduleClick, stopAllAudio } from "@/lib/audio";
import { useLabActivity } from "@/components/LabSessionContext";
import { tapProps } from "@/lib/tapProps";
import { judgeTap, scorePattern, summarizeOffsets, type PatternScore, type TapJudgement } from "@/lib/timing";
import type { Lab } from "@/lib/labs";

type Mode = "free" | "copy";
type Phase = "idle" | "count" | "listen" | "play" | "result";

interface RhythmLabProps {
  lab: Lab;
}

// One bar of four beats, split into sixteenths. 1 = hit, 0 = rest.
const PATTERNS: { name: string; pattern: number[] }[] = [
  { name: "Four on the Floor", pattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
  { name: "Eighth Notes", pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0] },
  { name: "Syncopation", pattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0] },
  { name: "Hip-Hop", pattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0] },
];

const LOOKAHEAD = 0.15; // seconds of clicks queued ahead of time
const KEEP = 24; // taps used for the running summary

const PHASE_TEXT: Record<Phase, string> = {
  idle: "",
  count: "Get ready",
  listen: "Listen",
  play: "Your turn",
  result: "",
};

function describe(offsetMs: number): string {
  const ms = Math.round(Math.abs(offsetMs));
  if (ms <= 5) return "right on it";
  return `${ms} ms ${offsetMs < 0 ? "early" : "late"}`;
}

export default function RhythmLab({ lab }: RhythmLabProps) {
  const recordActivity = useLabActivity();
  const [mode, setMode] = useState<Mode>("free");
  const [bpm, setBpm] = useState(90);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [last, setLast] = useState<TapJudgement | null>(null);
  const [offsets, setOffsets] = useState<number[]>([]);
  const [choice, setChoice] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState<PatternScore | null>(null);

  const interval = 60 / bpm;
  const start = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const session = useRef(0);
  const barTaps = useRef<number[]>([]);
  const phaseRef = useRef<Phase>("idle");

  const stop = useCallback(() => {
    session.current += 1;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stopAllAudio();
    phaseRef.current = "idle";
    setPhase("idle");
    setRunning(false);
    setBeat(-1);
  }, []);

  useEffect(() => stop, [stop]);

  /** Load samples, then pick a start time slightly in the future. Null if stopped meanwhile. */
  const begin = useCallback(async () => {
    stop();
    const id = session.current;
    const ctx = await loadClicks();
    if (id !== session.current) return null;
    start.current = ctx.currentTime + 0.25;
    setRunning(true);
    return ctx;
  }, [stop]);

  const startFree = useCallback(async () => {
    setLast(null);
    setOffsets([]);
    const ctx = await begin();
    if (!ctx) return;
    let queued = 0;
    timer.current = setInterval(() => {
      while (start.current + queued * interval < ctx.currentTime + LOOKAHEAD) {
        const when = start.current + queued * interval;
        // A background tab pauses timers. Skip missed beats instead of playing them in a burst.
        if (when > ctx.currentTime - 0.02) scheduleClick(when, queued % 4 === 0 ? "clave" : "woodblock");
        queued += 1;
      }
      setBeat(Math.floor((heardTime() - start.current) / interval));
    }, 25);
  }, [begin, interval]);

  const startCopy = useCallback(
    async (index: number) => {
      setChoice(index);
      setScore(null);
      const ctx = await begin();
      if (!ctx) return;
      const { pattern } = PATTERNS[index]!;
      const step = interval / 4;
      const bar = interval * 4;
      barTaps.current = [];
      for (let i = 0; i < 12; i++) scheduleClick(start.current + i * interval, "woodblock", 0.35);
      pattern.forEach((on, i) => {
        if (on) scheduleClick(start.current + bar + i * step, "clave");
      });
      timer.current = setInterval(() => {
        const t = heardTime() - start.current;
        const grace = Math.min(0.12, step * 0.6);
        const next: Phase = t < bar ? "count" : t < 2 * bar - grace ? "listen" : t < 3 * bar ? "play" : "result";
        setBeat(Math.floor(t / interval));
        if (next !== phaseRef.current) {
          phaseRef.current = next;
          setPhase(next);
        }
        if (next === "result") {
          if (timer.current) clearInterval(timer.current);
          timer.current = null;
          setScore(scorePattern(pattern, barTaps.current, start.current + 2 * bar, step));
          setRunning(false);
          setBeat(-1);
        }
      }, 20);
    },
    [begin, interval]
  );

  const handleTap = useCallback(() => {
    const now = heardTime();
    if (!running) {
      void (mode === "free" ? startFree() : startCopy(choice));
      return;
    }
    if (mode === "copy") {
      if (phaseRef.current !== "play") return;
      barTaps.current.push(now);
      void playClickSound(900, 0.05);
      recordActivity?.(1);
      return;
    }
    const result = judgeTap(now, start.current, interval);
    setLast(result);
    setOffsets((o) => [...o.slice(-(KEEP - 1)), result.offsetMs]);
    recordActivity?.(1);
  }, [running, mode, choice, interval, startFree, startCopy, recordActivity]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      handleTap();
    };
    // Browsers "click" a focused button when Space is released, so swallow that too.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleTap]);

  const changeBpm = (delta: number) => {
    stop();
    setScore(null);
    setBpm((b) => Math.min(160, Math.max(50, b + delta)));
  };

  const changeMode = (next: Mode) => {
    stop();
    setScore(null);
    setLast(null);
    setOffsets([]);
    setMode(next);
  };

  const summary = summarizeOffsets(offsets);
  const pattern = PATTERNS[choice]!.pattern;
  const tone =
    last?.grade === "perfect" ? "var(--accent-teal)" : last?.grade === "close" ? "var(--accent-amber)" : "var(--accent-coral)";
  const padLabel = !running ? (mode === "free" ? "Start" : score ? "Again" : "Start") : mode === "free" ? "Tap" : PHASE_TEXT[phase];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 pb-24">
      <div className="max-w-lg w-full space-y-6">
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-display font-semibold text-[var(--text-primary)]">{lab.name}</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            {lab.description}
          </p>
        </div>

        <div className="flex gap-2 p-1 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
          {(["free", "copy"] as const).map((m) => (
            <button
              key={m}
              onClick={() => changeMode(m)}
              aria-pressed={mode === m}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-colors"
              style={
                mode === m
                  ? { background: "var(--accent-teal-soft)", color: "var(--accent-teal)" }
                  : { color: "var(--text-muted)" }
              }
            >
              {m === "free" ? "Keep the beat" : "Copy a rhythm"}
            </button>
          ))}
        </div>

        {mode === "copy" && (
          <div className="flex flex-wrap gap-2 justify-center">
            {PATTERNS.map(({ name }, i) => (
              <button
                key={name}
                onClick={() => void startCopy(i)}
                aria-pressed={choice === i}
                className="px-3 py-2 rounded-lg text-xs"
                style={{
                  background: choice === i ? "var(--accent-teal-soft)" : "var(--bg-surface)",
                  color: choice === i ? "var(--accent-teal)" : "var(--text-secondary)",
                }}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        <motion.button
          {...tapProps(handleTap)}
          whileTap={{ scale: 0.97 }}
          className="mx-auto w-52 h-52 rounded-full flex items-center justify-center text-xl font-semibold select-none"
          style={{ background: "var(--ink)", color: "var(--paper)", touchAction: "manipulation" }}
        >
          {padLabel}
        </motion.button>

        <div className="flex justify-center gap-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-3 h-3 rounded-full"
              style={{ background: beat >= 0 && beat % 4 === i ? "var(--accent-teal)" : "var(--bg-elevated)" }}
            />
          ))}
        </div>

        {mode === "free" && (
          <div className="parchment-card p-4 space-y-3">
            <div className="relative h-10" role="img" aria-label="Your last taps, early on the left and late on the right">
              <div className="absolute inset-x-0 top-1/2 h-px" style={{ background: "var(--border-subtle)" }} />
              <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: "var(--ink)" }} />
              {offsets.map((ms, i) => (
                <span
                  key={i}
                  className="absolute top-1/2 w-2 h-2 -mt-1 -ml-1 rounded-full"
                  style={{
                    left: `${50 + Math.max(-150, Math.min(150, ms)) / 3.1}%`,
                    background: i === offsets.length - 1 ? tone : "var(--text-muted)",
                    opacity: i === offsets.length - 1 ? 1 : 0.15 + (0.45 * i) / offsets.length,
                  }}
                />
              ))}
            </div>
            <div className="flex justify-between text-xs" style={{ color: "var(--text-muted)" }}>
              <span>early</span>
              <span className="text-sm font-medium" style={{ color: last ? tone : "var(--text-muted)" }}>
                {last ? describe(last.offsetMs) : "Tap on every click"}
              </span>
              <span>late</span>
            </div>
            {summary && (
              <p className="text-sm text-center" style={{ color: "var(--text-secondary)" }}>
                {Math.abs(summary.meanMs) < 8
                  ? "You sit right on the beat"
                  : `You lean ${Math.round(Math.abs(summary.meanMs))} ms ${summary.meanMs < 0 ? "early" : "late"}`}
                , and your taps vary by about {Math.round(summary.spreadMs)} ms.
              </p>
            )}
          </div>
        )}

        {mode === "copy" && (
          <div className="parchment-card p-4 space-y-3">
            <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
              {pattern.map((on, i) => (
                <span
                  key={i}
                  className="h-7 rounded-sm"
                  style={{
                    background: !score
                      ? "var(--bg-elevated)"
                      : score.slots[i]
                        ? "var(--accent-teal)"
                        : on
                          ? "var(--accent-coral)"
                          : "var(--bg-elevated)",
                    marginLeft: i % 4 === 0 && i > 0 ? 3 : 0,
                  }}
                />
              ))}
            </div>
            <p className="text-sm text-center" style={{ color: "var(--text-secondary)" }} aria-live="polite">
              {score
                ? `${score.percent}%. ${score.hits} hit, ${score.missed} missed, ${score.extra} extra.`
                : "One bar of clicks, one bar to listen, then tap it back."}
            </p>
          </div>
        )}

        <div className="flex items-center justify-center gap-3">
          {[-5, 5].map((delta, i) => (
            <button
              key={delta}
              onClick={() => changeBpm(delta)}
              aria-label={delta < 0 ? "Slower" : "Faster"}
              className="w-10 h-10 rounded-full text-xl"
              style={{ background: "var(--bg-elevated)", order: i * 2 }}
            >
              {delta < 0 ? "−" : "+"}
            </button>
          ))}
          <span className="text-xl tabular-nums w-24 text-center" style={{ color: "var(--accent-teal)", order: 1 }}>
            {bpm} BPM
          </span>
        </div>

        <div className="flex justify-center gap-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <span>Space bar works too</span>
          {running && (
            <button onClick={stop} className="underline">
              Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
