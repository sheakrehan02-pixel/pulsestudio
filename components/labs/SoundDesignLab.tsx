"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useLabActivity } from "@/components/LabSessionContext";
import { playFluteNote, playMarimbaNote, playPianoNote, playViolinNote, readWaveform, stopAllAudio } from "@/lib/audio";
import type { Lab } from "@/lib/labs";

interface SoundDesignLabProps {
  lab: Lab;
}

type WaveType = "flute" | "violin" | "piano" | "marimba";

const PRESETS: { name: string; freq: number; wave: WaveType; desc: string }[] = [
  { name: "Flute line", freq: 440, wave: "flute", desc: "Round and breathy" },
  { name: "Violin stroke", freq: 440, wave: "violin", desc: "Bowed and bright" },
  { name: "Piano tone", freq: 262, wave: "piano", desc: "Struck string" },
  { name: "Marimba bar", freq: 330, wave: "marimba", desc: "Wooden mallet" },
  { name: "Low piano", freq: 131, wave: "piano", desc: "Deep bass" },
];

export default function SoundDesignLab({ lab }: SoundDesignLabProps) {
  const recordActivity = useLabActivity();
  const [frequency, setFrequency] = useState(440);
  const [waveType, setWaveType] = useState<WaveType>("flute");
  const [detune, setDetune] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trace, setTrace] = useState("0,50 100,50");
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
      stopAllAudio();
    };
  }, []);

  const showFor = (ms: number) => {
    if (doneTimer.current) clearTimeout(doneTimer.current);
    setIsPlaying(true);
    doneTimer.current = setTimeout(() => setIsPlaying(false), ms);
  };

  const playSound = async () => {
    const freq = frequency * Math.pow(2, detune / 1200);
    if (waveType === "flute") await playFluteNote(freq, 0.8);
    else if (waveType === "violin") await playViolinNote(freq, 0.9);
    else if (waveType === "marimba") await playMarimbaNote(freq, 0.6);
    else await playPianoNote(freq, 0.8);
  };

  const togglePlay = async () => {
    recordActivity?.(1);
    if (isPlaying) {
      stopAllAudio();
      setIsPlaying(false);
    } else {
      await playSound();
      showFor(900);
    }
  };

  const loadPreset = (p: typeof PRESETS[0]) => {
    setFrequency(p.freq);
    setWaveType(p.wave);
    const freq = p.freq;
    if (p.wave === "flute") void playFluteNote(freq, 0.8);
    else if (p.wave === "violin") void playViolinNote(freq, 0.9);
    else if (p.wave === "marimba") void playMarimbaNote(freq, 0.6);
    else void playPianoNote(freq, 0.8);
    showFor(900);
  };

  // Draw what is really coming out of the speakers, about 12 ms at a time.
  // The start is lined up with a rising zero crossing so the shape holds still.
  useEffect(() => {
    if (!isPlaying) return;
    const data = new Float32Array(2048);
    const SHOWN = 560;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!readWaveform(data)) return;
      let start = 0;
      while (start < data.length - SHOWN - 1 && !(data[start]! <= 0 && data[start + 1]! > 0)) start++;
      let peak = 0;
      for (let i = 0; i < SHOWN; i++) peak = Math.max(peak, Math.abs(data[start + i]!));
      if (peak < 0.004) return;
      let points = "";
      for (let i = 0; i < SHOWN; i += 2) points += `${((i / SHOWN) * 100).toFixed(2)},${(50 - (data[start + i]! / peak) * 40).toFixed(2)} `;
      setTrace(points);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 pb-24">
      <div className="parchment-card max-w-md w-full space-y-6 p-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="sheet-title text-3xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
            {lab.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>Recorded flute, violin, piano, and marimba</p>
        </motion.div>

        {/* Presets */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-2 sm:grid-cols-3 gap-2"
        >
          {PRESETS.map((preset) => (
            <motion.button
              key={preset.name}
              onClick={() => loadPreset(preset)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="p-3 rounded-xl text-left transition-colors"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div className="font-medium text-sm" style={{ color: "var(--accent-teal)" }}>{preset.name}</div>
              <div className="text-xs" style={{ color: "var(--text-muted)" }}>{preset.desc}</div>
            </motion.button>
          ))}
        </motion.div>

        {/* Live Waveform */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl p-6"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>Live waveform, scaled to fit</div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-32" role="img" aria-label="Live waveform">
            <motion.polyline
              points={trace}
              fill="none"
              stroke="var(--accent-teal)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>

        {/* Controls */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span style={{ color: "var(--text-muted)" }}>Frequency</span>
              <span className="font-mono" style={{ color: "var(--accent-teal)" }}>{frequency} Hz</span>
            </div>
            <input
              type="range"
              min="110"
              max="1320"
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              className="w-full h-2 rounded-full"
              style={{ background: "var(--bg-surface)" }}
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span style={{ color: "var(--text-muted)" }}>Detune</span>
              <span className="font-mono" style={{ color: "var(--accent-teal)" }}>{detune}¢</span>
            </div>
            <input
              type="range"
              min="-50"
              max="50"
              value={detune}
              onChange={(e) => setDetune(Number(e.target.value))}
              className="w-full h-2 rounded-full"
              style={{ background: "var(--bg-surface)" }}
            />
          </div>

          <div>
            <div className="text-sm mb-2" style={{ color: "var(--text-muted)" }}>Instrument</div>
            <div className="grid grid-cols-4 gap-2">
              {(["flute", "violin", "piano", "marimba"] as WaveType[]).map((w) => (
                <motion.button
                  key={w}
                  onClick={() => setWaveType(w)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="py-2 rounded-lg text-xs font-medium capitalize"
                  style={{
                    background: waveType === w ? "var(--accent-teal-soft)" : "var(--bg-elevated)",
                    color: waveType === w ? "var(--accent-teal)" : "var(--text-muted)",
                    border: waveType === w ? "1px solid rgba(90, 154, 142, 0.4)" : undefined,
                  }}
                >
                  {w}
                </motion.button>
              ))}
            </div>
          </div>

          <motion.button
            onClick={togglePlay}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full py-4 rounded-xl text-white font-bold text-lg"
            style={{ background: "var(--ink)" }}
          >
            {isPlaying ? "Stop" : "Play"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
