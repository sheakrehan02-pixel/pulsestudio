"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { playPianoNote } from "@/lib/audio";
import ClickablePiano from "@/components/ClickablePiano";
import { useLabActivity } from "@/components/LabSessionContext";
import type { Lab } from "@/lib/labs";
import { useQuizTally } from "@/lib/useQuizTally";

interface PitchLabProps {
  lab: Lab;
}

type Mode = "explore" | "find";

const PIANO_KEYS = [
  { note: "C", frequency: 261.63, isSharp: false },
  { note: "C#", frequency: 277.18, isSharp: true },
  { note: "D", frequency: 293.66, isSharp: false },
  { note: "D#", frequency: 311.13, isSharp: true },
  { note: "E", frequency: 329.63, isSharp: false },
  { note: "F", frequency: 349.23, isSharp: false },
  { note: "F#", frequency: 369.99, isSharp: true },
  { note: "G", frequency: 392, isSharp: false },
  { note: "G#", frequency: 415.3, isSharp: true },
  { note: "A", frequency: 440, isSharp: false },
  { note: "A#", frequency: 466.16, isSharp: true },
  { note: "B", frequency: 493.88, isSharp: false },
  { note: "C5", frequency: 523.25, isSharp: false },
];

const WHITE_INDICES = [0, 2, 4, 5, 7, 9, 11, 12];
const WHITE_KEY_WIDTH = 48;
const BLACK_KEY_WIDTH = 32;
const WHITE_KEY_HEIGHT = 180;
const BLACK_KEY_HEIGHT = 110;

export default function PitchLab({ lab }: PitchLabProps) {
  const recordActivity = useLabActivity();
  const tally = useQuizTally("pitch");
  const [mode, setMode] = useState<Mode>("explore");
  const [activeKeys, setActiveKeys] = useState<Set<string>>(new Set());
  const [lastPlayed, setLastPlayed] = useState<string | null>(null);
  const [targetNote, setTargetNote] = useState<typeof PIANO_KEYS[0] | null>(null);
  const [hue, setHue] = useState(280);
  const [found, setFound] = useState<boolean | null>(null);

  const handleKeyPress = useCallback(
    (note: string, frequency: number) => {
      recordActivity?.(1);
      void playPianoNote(frequency, 0.4);
      setLastPlayed(note);
      setActiveKeys((prev) => new Set([...prev, note]));
      setHue(280 + (frequency - 261) * 2);
      setTimeout(() => setActiveKeys((prev) => {
        const n = new Set(prev);
        n.delete(note);
        return n;
      }), 280);

      if (mode === "find" && targetNote && found !== true) {
        const key = PIANO_KEYS.find((k) => k.note === note);
        if (key && Math.abs(key.frequency - targetNote.frequency) < 1) {
          setFound(true);
          tally.firstTry(true);
          setTimeout(() => {
            const next = PIANO_KEYS[Math.floor(Math.random() * PIANO_KEYS.length)]!;
            setTargetNote(next);
            tally.nextQuestion();
            setFound(null);
            void playPianoNote(next.frequency, 0.5);
          }, 800);
        } else {
          setFound(false);
          tally.firstTry(false);
          setTimeout(() => setFound(null), 600);
        }
      }
    },
    [recordActivity, mode, targetNote, found]
  );

  const startFindMode = useCallback(() => {
    tally.nextQuestion();
    setMode("find");
    const next = PIANO_KEYS[Math.floor(Math.random() * PIANO_KEYS.length)]!;
    setTargetNote(next);
    setFound(null);
    setTimeout(() => void playPianoNote(next.frequency, 0.6), 300);
  }, []);

  useEffect(() => {
    const map: Record<string, { note: string; frequency: number }> = {};
    "asdfghjklzxcvbnm".split("").forEach((k, i) => {
      const w = PIANO_KEYS[WHITE_INDICES[i]];
      if (w) map[k] = { note: w.note, frequency: w.frequency };
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const m = map[e.key.toLowerCase()];
      if (m) {
        e.preventDefault();
        handleKeyPress(m.note, m.frequency);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleKeyPress]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 pb-24 transition-colors duration-300"
      style={{
        background: "transparent",
      }}
    >
      <div className="w-full max-w-lg space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="parchment-card p-5 text-center"
        >
          <h1 className="sheet-title text-3xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
            {lab.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>{lab.description}</p>
        </motion.div>

        <div className="flex gap-2">
          <button
            onClick={() => setMode("explore")}
            className="flex-1 py-2 rounded-xl text-sm font-medium"
            style={{
              background: mode === "explore" ? "var(--accent-coral-soft)" : "var(--bg-elevated)",
              color: mode === "explore" ? "var(--accent-coral)" : "var(--text-muted)",
            }}
          >
            Explore
          </button>
          <motion.button
            onClick={startFindMode}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex-1 py-2 rounded-xl text-sm font-medium"
            style={{
              background: "var(--accent-amber-soft)",
              color: "var(--accent-amber)",
              border: "1px solid rgba(232, 184, 74, 0.35)",
            }}
          >
            Find the Note
          </motion.button>
        </div>

        {mode === "find" && targetNote && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between p-4 rounded-2xl"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <span style={{ color: "var(--text-secondary)" }}>Which key did you hear?</span>
            <AnimatePresence mode="wait">
              {found === true ? (
                <motion.span
                  key="correct"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="font-bold"
                  style={{ color: "var(--accent-teal)" }}
                >
                  ✓ {targetNote.note}
                </motion.span>
              ) : found === false ? (
                <motion.span
                  key="wrong"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={{ color: "var(--accent-coral)" }}
                >
                  Try again
                </motion.span>
              ) : (
                <motion.span
                  key="target"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-2xl font-mono font-bold"
                  style={{ color: "var(--accent-coral)" }}
                >
                  ?
                </motion.span>
              )}
            </AnimatePresence>
            <button
              onClick={() => void playPianoNote(targetNote.frequency, 0.5)}
              className="px-3 py-1 rounded-lg text-sm"
              style={{ background: "var(--accent-coral-soft)", color: "var(--accent-coral)" }}
            >
              🔊 Play
            </button>
          </motion.div>
        )}

        <div className="parchment-card p-3">
          <ClickablePiano onNote={handleKeyPress} />
        </div>

        <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>A S D F G H J K L · White keys</p>
      </div>
    </div>
  );
}
