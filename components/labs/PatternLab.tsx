"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { heardTime, loadSounds, playEvents, playSuccessSound, scheduleSound, stopAllAudio } from "@/lib/audio";
import { challengeGrid, checkGrid, copyGrid, emptyGrid, PRESETS, STEPS, type Grid, type GridCheck, type Row } from "@/lib/patterns";
import { useLabActivity } from "@/components/LabSessionContext";
import { useQuizTally } from "@/lib/useQuizTally";
import type { Lab } from "@/lib/labs";

const ROWS: { id: Row; label: string; color: string }[] = [
  { id: "kick", label: "Kick", color: "#8a5a2b" },
  { id: "snare", label: "Snare", color: "#a3483a" },
  { id: "hat", label: "Hi-hat", color: "#3f6f66" },
  { id: "melody", label: "Piano", color: "#4a4038" },
];
// C major pentatonic, so any combination sounds fine together.
const PENTATONIC = [261.63, 293.66, 329.63, 392, 440, 523.25, 440, 392];
const soundFor = (r: Row, step: number) =>
  r === "melody" ? { kind: "piano", freq: PENTATONIC[Math.floor(step / 2) % 8]!, gain: 0.7, dur: 0.6 } : { kind: r };
const EVERY_SOUND = [...(["kick", "snare", "hat"] as Row[]).map((r) => soundFor(r, 0)), ...PENTATONIC.map((freq) => ({ kind: "piano", freq, gain: 0.7, dur: 0.6 }))];
const ROUNDS = 3;

export default function PatternLab({ lab }: { lab: Lab }) {
  const recordActivity = useLabActivity();
  const tally = useQuizTally("pattern", ROUNDS);
  const [mode, setMode] = useState<"build" | "challenge">("build");
  const [grid, setGrid] = useState<Grid>(emptyGrid);
  const [bpm, setBpm] = useState(100);
  const [source, setSource] = useState<"mine" | "target" | null>(null);
  const [step, setStep] = useState(-1);
  const [target, setTarget] = useState<Grid | null>(null);
  const [round, setRound] = useState(1);
  const [check, setCheck] = useState<GridCheck | null>(null);
  const [firstTries, setFirstTries] = useState(0);
  const [tries, setTries] = useState(0);

  // The player reads these, so edits and tempo changes are heard straight away.
  const live = useRef({ grid, bpm, target });
  live.current = { grid, bpm, target };
  const running = useRef(0);

  const stop = useCallback(() => {
    running.current += 1;
    stopAllAudio();
    setSource(null);
    setStep(-1);
  }, []);
  useEffect(() => stop, [stop]);

  const play = useCallback(async (what: "mine" | "target", bars = Infinity) => {
    stop();
    const run = running.current;
    setSource(what);
    const ctx = await loadSounds(EVERY_SOUND);
    if (run !== running.current) return;
    let next = 0;
    let when = ctx.currentTime + 0.1;
    const queue: { step: number; when: number }[] = [];

    // Place each step a little ahead on the audio clock. A page timer alone drifts.
    const fill = () => {
      if (run !== running.current) return;
      while (when < ctx.currentTime + 0.12 && next < bars * STEPS) {
        const at = next % STEPS;
        const g = what === "target" ? live.current.target : live.current.grid;
        if (g) for (const { id } of ROWS) if (g[id][at]) scheduleSound(when, soundFor(id, at));
        queue.push({ step: at, when });
        when += 60 / live.current.bpm / 4;
        next++;
      }
      if (next >= bars * STEPS && ctx.currentTime > when + 0.1) {
        setSource(null);
        setStep(-1);
        return;
      }
      setTimeout(fill, 25);
    };
    const show = () => {
      if (run !== running.current) return;
      const now = heardTime();
      while (queue.length > 1 && queue[1]!.when <= now) queue.shift();
      if (queue[0] && queue[0].when <= now) setStep(what === "mine" ? queue[0].step : -1);
      requestAnimationFrame(show);
    };
    fill();
    requestAnimationFrame(show);
  }, [stop]);

  const toggle = (r: Row, i: number) => {
    if (mode === "challenge" && (r === "hat" || r === "melody")) return;
    recordActivity?.(1);
    setCheck(null);
    const on = !grid[r][i];
    setGrid((g) => ({ ...g, [r]: g[r].map((v, j) => (j === i ? on : v)) }));
    if (on && !source) void playEvents([{ at: 0, sound: soundFor(r, i) }], 0.01);
  };

  const ask = (n: number) => {
    stop();
    const t = challengeGrid(n);
    live.current.target = t;
    setTarget(t);
    setRound(n);
    setTries(0);
    setCheck(null);
    tally.nextQuestion();
    setGrid({ ...emptyGrid(), hat: [...t.hat] });
    void play("target", 2);
  };

  const submit = () => {
    if (!target) return;
    stop();
    recordActivity?.(1);
    const c = checkGrid(grid, target);
    setCheck(c);
    tally.firstTry(c.right);
    if (c.right) {
      if (tries === 0) setFirstTries((n) => n + 1);
      void playSuccessSound();
    }
    setTries((t) => t + 1);
  };

  const rows = mode === "challenge" ? ROWS.slice(0, 3) : ROWS;
  const plain = { background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" };
  const strong = { background: "var(--ink)", color: "var(--paper)" };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 pb-24">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <h1 className="font-display text-3xl font-semibold" style={{ color: "var(--text-primary)" }}>{lab.name}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            {mode === "build" ? "One bar, sixteen steps. Change it while it plays." : "Hear a beat, then rebuild the kick and snare."}
          </p>
        </div>

        <div className="flex justify-center gap-2">
          <button className="min-h-11 px-4 text-sm font-medium" aria-pressed={mode === "build"} style={mode === "build" ? strong : plain} onClick={() => { stop(); setMode("build"); setGrid(emptyGrid()); setCheck(null); }}>Build</button>
          <button className="min-h-11 px-4 text-sm font-medium" aria-pressed={mode === "challenge"} style={mode === "challenge" ? strong : plain} onClick={() => { setMode("challenge"); setFirstTries(0); ask(1); }}>Challenge</button>
        </div>

        {mode === "build" && (
          <div className="flex flex-wrap justify-center gap-2">
            {PRESETS.map((p) => (
              <button key={p.name} className="min-h-11 px-3 text-sm" style={plain} onClick={() => setGrid(copyGrid(p.grid))}>{p.name}</button>
            ))}
          </div>
        )}

        <div className="parchment-card overflow-x-auto p-4">
          <div className="min-w-[540px] space-y-2">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <div className="w-14 shrink-0 text-xs font-semibold" style={{ color: r.color }}>{r.label}</div>
                <div className="flex flex-1">
                  {Array.from({ length: STEPS }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => toggle(r.id, i)}
                      disabled={mode === "challenge" && r.id === "hat"}
                      aria-pressed={grid[r.id][i]}
                      aria-label={`${r.label}, beat ${Math.floor(i / 4) + 1}, part ${(i % 4) + 1}`}
                      className="h-10 min-w-0 flex-1"
                      style={{
                        marginLeft: i % 4 === 0 && i ? 8 : 2,
                        background: grid[r.id][i] ? r.color : "var(--bg-surface)",
                        opacity: mode === "challenge" && r.id === "hat" ? 0.45 : 1,
                        border: `1px solid ${step === i ? "var(--ink)" : "var(--border-subtle)"}`,
                        boxShadow: step === i ? "inset 0 0 0 1px var(--ink)" : undefined,
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex gap-2 text-[10px]" style={{ color: "var(--text-muted)" }} aria-hidden="true">
              <div className="w-14 shrink-0" />
              <div className="flex flex-1">
                {[1, 2, 3, 4].map((b) => <span key={b} className="flex-1 pl-1">{b}</span>)}
              </div>
            </div>
          </div>
        </div>

        <label className="block text-sm" style={{ color: "var(--text-muted)" }}>
          Tempo: {bpm} BPM
          <input type="range" min={60} max={160} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="mt-2 w-full" />
        </label>

        {mode === "build" ? (
          <div className="flex justify-center gap-3">
            <button className="min-h-11 px-8 font-semibold" style={strong} onClick={() => { recordActivity?.(1); if (source) stop(); else void play("mine"); }}>{source ? "Stop" : "Play"}</button>
            <button className="min-h-11 px-6" style={plain} onClick={() => setGrid(emptyGrid())}>Clear</button>
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>Beat {round} of {ROUNDS}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="min-h-11 px-5" style={plain} onClick={() => (source === "target" ? stop() : void play("target", 2))}>{source === "target" ? "Stop" : "Hear the beat"}</button>
              <button className="min-h-11 px-5" style={plain} onClick={() => (source === "mine" ? stop() : void play("mine", 2))}>{source === "mine" ? "Stop" : "Hear mine"}</button>
              {!check?.right && <button className="min-h-11 px-6 font-semibold" style={strong} onClick={submit}>Check</button>}
              {check?.right && round < ROUNDS && <button className="min-h-11 px-6 font-semibold" style={strong} onClick={() => ask(round + 1)}>Next beat</button>}
              {check?.right && round === ROUNDS && <button className="min-h-11 px-6 font-semibold" style={strong} onClick={() => { setFirstTries(0); ask(1); }}>Play again</button>}
            </div>
            <p role="status" className="min-h-5 text-sm" style={{ color: "var(--text-secondary)" }}>
              {check &&
                (check.right
                  ? round === ROUNDS
                    ? `Done. ${firstTries} of ${ROUNDS} on the first try.`
                    : "That's the beat."
                  : [check.missing && `${check.missing} ${check.missing === 1 ? "hit is" : "hits are"} missing`, check.extra && `${check.extra} should not be there`].filter(Boolean).join(", ") + ".")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
