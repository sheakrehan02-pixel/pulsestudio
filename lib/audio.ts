// Sample-based audio engine.
// Piano, violin, flute, marimba, woodblock, clave, hi-hat: University of Iowa MIS.
// Kick, snare, hi-hat: Wikimedia Commons drum-kit recordings.

import { buzz } from "./native";

type Voice = {
  stop: (when?: number) => void;
};

type SampleBank = Map<string, AudioBuffer>;

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let analyser: AnalyserNode | null = null;
let samplesReady: Promise<void> | null = null;
let playbackGeneration = 0;
let lastPeak = 0;
let lastPlay = "none";

const pianoBuffers: SampleBank = new Map();
const percBuffers: SampleBank = new Map();
const violinBuffers: SampleBank = new Map();
const fluteBuffers: SampleBank = new Map();
const marimbaBuffers: SampleBank = new Map();
const loading = new Map<string, Promise<AudioBuffer | null>>();
const activeVoices = new Set<Voice>();
const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
const pendingWaiters = new Set<() => void>();

const PIANO_NOTES: { name: string; midi: number }[] = [];
const NOTE_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
for (let octave = 2; octave <= 6; octave++) {
  for (let i = 0; i < NOTE_NAMES.length; i++) {
    const name = `${NOTE_NAMES[i]}${octave}`;
    const midi = (octave + 1) * 12 + i;
    PIANO_NOTES.push({ name, midi });
    if (name === "C6") break;
  }
}

const MARIMBA_NOTES = ["C4", "Db4", "D4", "Eb4", "E4", "F4", "Gb4", "G4", "Ab4", "A4", "Bb4", "B4"].map(
  (name, i) => ({ name, midi: 60 + i })
);
const FLUTE_NOTES = [
  { name: "B3", midi: 59 },
  { name: "C4", midi: 60 },
  { name: "A4", midi: 69 },
];
const VIOLIN_NOTES = [
  { name: "A4", midi: 69 },
  { name: "B4", midi: 71 },
];

function midiFromFrequency(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440);
}

function frequencyFromMidi(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 1;
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    masterGain.connect(analyser);
    analyser.connect(audioContext.destination);
  }
  return audioContext;
}

function destination(): AudioNode {
  getContext();
  return masterGain!;
}

function measurePeak() {
  if (!analyser) return;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let peak = 0;
  for (const value of data) {
    peak = Math.max(peak, Math.abs(value - 128) / 128);
  }
  lastPeak = Math.max(lastPeak * 0.85, peak);
}

export function getAudioDebugState() {
  measurePeak();
  return {
    contextState: audioContext?.state ?? "none",
    piano: pianoBuffers.size,
    percussion: percBuffers.size,
    violin: violinBuffers.size,
    flute: fluteBuffers.size,
    marimba: marimbaBuffers.size,
    voices: activeVoices.size,
    lastPeak,
    lastPlay,
    generation: playbackGeneration,
  };
}

export function getPlaybackGeneration(): number {
  return playbackGeneration;
}

export function scheduleAudioTimeout(fn: () => void, ms: number): ReturnType<typeof setTimeout> {
  const generation = playbackGeneration;
  const id = setTimeout(() => {
    pendingTimers.delete(id);
    pendingWaiters.delete(fn);
    if (generation === playbackGeneration) fn();
  }, ms);
  pendingTimers.add(id);
  pendingWaiters.add(fn);
  return id;
}

export function waitForAudio(ms: number): Promise<void> {
  const generation = playbackGeneration;
  return new Promise((resolve) => {
    scheduleAudioTimeout(() => resolve(), ms);
    if (generation !== playbackGeneration) resolve();
  });
}

export function stopAllAudio(): void {
  playbackGeneration += 1;
  pendingTimers.forEach((id) => clearTimeout(id));
  pendingTimers.clear();
  pendingWaiters.forEach((resolve) => resolve());
  pendingWaiters.clear();

  const ctx = audioContext;
  const now = ctx?.currentTime ?? 0;
  activeVoices.forEach((voice) => {
    try {
      voice.stop(now);
    } catch {
      // Already stopped.
    }
  });
  activeVoices.clear();

  if (masterGain && ctx) {
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(1, now);
  }
}

export async function unlockAudio(): Promise<AudioContext> {
  const ctx = getContext();
  if (ctx.state !== "running") {
    try {
      await ctx.resume();
    } catch {
      // Autoplay policies can reject until a later gesture.
    }
  }
  if (!samplesReady) {
    samplesReady = loadSamples(ctx);
  }
  return ctx;
}

export async function initAudioContext(): Promise<AudioContext> {
  return unlockAudio();
}

export function preloadAudio(): void {
  if (typeof window === "undefined") return;
  void unlockAudio();
}

async function decodeUrl(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const raw = await res.arrayBuffer();
    return await ctx.decodeAudioData(raw.slice(0));
  } catch {
    return null;
  }
}

async function loadOne(ctx: AudioContext, bank: SampleBank, key: string, url: string): Promise<AudioBuffer | null> {
  const cached = bank.get(key);
  if (cached) return cached;
  const pending = loading.get(url);
  if (pending) return pending;
  const job = decodeUrl(ctx, url).then((buf) => {
    if (buf) bank.set(key, buf);
    loading.delete(url);
    return buf;
  });
  loading.set(url, job);
  return job;
}

async function loadSamples(ctx: AudioContext): Promise<void> {
  const jobs: Promise<unknown>[] = [];
  for (const { name } of PIANO_NOTES) {
    jobs.push(loadOne(ctx, pianoBuffers, name, `/samples/piano/${name}.mp3`));
  }
  for (const name of ["kick", "snare", "hihat", "woodblock", "clave", "iowa-hihat"]) {
    jobs.push(loadOne(ctx, percBuffers, name, `/samples/percussion/${name}.mp3`));
  }
  for (const { name } of VIOLIN_NOTES) {
    jobs.push(loadOne(ctx, violinBuffers, name, `/samples/violin/${name}.mp3`));
  }
  for (const { name } of FLUTE_NOTES) {
    jobs.push(loadOne(ctx, fluteBuffers, name, `/samples/flute/${name}.mp3`));
  }
  for (const { name } of MARIMBA_NOTES) {
    jobs.push(loadOne(ctx, marimbaBuffers, name, `/samples/marimba/${name}.mp3`));
  }
  await Promise.all(jobs);
}

function nearestNote(frequency: number, notes: { name: string; midi: number }[]) {
  const midi = midiFromFrequency(frequency);
  let best = notes[0]!;
  let bestDist = Math.abs(best.midi - midi);
  for (const note of notes) {
    const dist = Math.abs(note.midi - midi);
    if (dist < bestDist) {
      best = note;
      bestDist = dist;
    }
  }
  return best;
}

function playBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  options: { rate?: number; gain?: number; duration?: number; when?: number } = {}
) {
  const source = ctx.createBufferSource();
  const gainNode = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = options.rate ?? 1;
  source.connect(gainNode);
  gainNode.connect(destination());

  const now = Math.max(ctx.currentTime, options.when ?? 0);
  const peak = options.gain ?? 0.9;
  const natural = buffer.duration / (options.rate ?? 1);
  const duration = Math.min(options.duration ?? natural, natural);
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(peak, now + 0.008);
  const fadeAt = Math.max(now + 0.03, now + duration - 0.06);
  gainNode.gain.setValueAtTime(peak, fadeAt);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const voice: Voice = {
    stop: (when) => {
      try {
        source.stop(when);
      } catch {
        // Already stopped.
      }
    },
  };
  activeVoices.add(voice);
  source.onended = () => activeVoices.delete(voice);
  source.start(now);
  source.stop(now + duration + 0.02);
  window.setTimeout(measurePeak, 40);
}

async function playFromBank(
  bank: SampleBank,
  notes: { name: string; midi: number }[],
  folder: string,
  frequency: number,
  duration: number,
  gain: number,
  label: string
) {
  const ctx = await unlockAudio();
  const sample = nearestNote(frequency, notes);
  const buffer =
    bank.get(sample.name) ??
    (await loadOne(ctx, bank, sample.name, `/samples/${folder}/${sample.name}.mp3`));
  if (!buffer) {
    lastPlay = `${label}:missing:${sample.name}`;
    return false;
  }
  playBuffer(ctx, buffer, {
    rate: frequency / frequencyFromMidi(sample.midi),
    gain,
    duration,
  });
  lastPlay = `${label}:${sample.name}`;
  return true;
}

export async function playClickSound(frequency: number = 800, duration: number = 0.1) {
  const ctx = await unlockAudio();
  const key = frequency >= 900 ? "clave" : "woodblock";
  const buffer =
    percBuffers.get(key) ??
    (await loadOne(ctx, percBuffers, key, `/samples/percussion/${key}.mp3`)) ??
    percBuffers.get("clave") ??
    percBuffers.get("woodblock");
  if (!buffer) {
    lastPlay = "click:missing";
    return;
  }
  playBuffer(ctx, buffer, { gain: 0.9, duration: Math.max(duration, buffer.duration) });
  lastPlay = `click:${key}`;
}

/** Current audio-clock time, corrected for the delay before sound reaches the speaker. */
export function heardTime(): number {
  const ctx = getContext();
  return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
}

export async function loadClicks(): Promise<AudioContext> {
  const ctx = await unlockAudio();
  await Promise.all(
    ["woodblock", "clave"].map((key) => loadOne(ctx, percBuffers, key, `/samples/percussion/${key}.mp3`))
  );
  return ctx;
}

type ClipSound = { kind: string; freq?: number; gain?: number; dur?: number };

const PITCHED: Record<string, { bank: SampleBank; notes: { name: string; midi: number }[] }> = {
  piano: { bank: pianoBuffers, notes: PIANO_NOTES },
  violin: { bank: violinBuffers, notes: VIOLIN_NOTES },
  flute: { bank: fluteBuffers, notes: FLUTE_NOTES },
  marimba: { bank: marimbaBuffers, notes: MARIMBA_NOTES },
};
const PERCUSSION: Record<string, { file: string; gain: number }> = {
  kick: { file: "kick", gain: 0.95 },
  snare: { file: "snare", gain: 0.9 },
  hat: { file: "iowa-hihat", gain: 0.7 },
  click: { file: "clave", gain: 0.9 },
};

async function bufferFor(ctx: AudioContext, sound: ClipSound): Promise<{ buffer: AudioBuffer; rate: number; gain: number } | null> {
  const pitched = PITCHED[sound.kind];
  if (pitched && sound.freq) {
    const sample = nearestNote(sound.freq, pitched.notes);
    const buffer = await loadOne(ctx, pitched.bank, sample.name, `/samples/${sound.kind}/${sample.name}.mp3`);
    return buffer && { buffer, rate: sound.freq / frequencyFromMidi(sample.midi), gain: sound.gain ?? 0.9 };
  }
  const perc = PERCUSSION[sound.kind];
  if (!perc) return null;
  const buffer = await loadOne(ctx, percBuffers, perc.file, `/samples/percussion/${perc.file}.mp3`);
  return buffer && { buffer, rate: 1, gain: sound.gain ?? perc.gain };
}

/**
 * Load every sound first, then place them all on the audio clock.
 * Returns the clock time at which the clip starts, or null if it was cancelled.
 */
export async function playEvents(events: { at: number; sound: ClipSound }[], lead = 0.08): Promise<number | null> {
  const generation = playbackGeneration;
  const ctx = await unlockAudio();
  const ready = await Promise.all(events.map((e) => bufferFor(ctx, e.sound)));
  if (generation !== playbackGeneration) return null;
  const start = ctx.currentTime + lead;
  events.forEach((e, i) => {
    const r = ready[i];
    if (!r) return;
    playBuffer(ctx, r.buffer, { when: start + e.at, rate: r.rate, gain: r.gain, duration: e.sound.dur });
    if (e.sound.kind === "click") buzzAt(start + e.at);
  });
  lastPlay = `clip:${events.length}`;
  return start;
}

const readySounds = new Map<string, { buffer: AudioBuffer; rate: number; gain: number }>();
const soundKey = (s: ClipSound) => `${s.kind}:${s.freq ?? ""}:${s.gain ?? ""}`;

/** Load sounds so scheduleSound() can place them without waiting. */
export async function loadSounds(sounds: ClipSound[]): Promise<AudioContext> {
  const ctx = await unlockAudio();
  await Promise.all(
    sounds.map(async (s) => {
      if (readySounds.has(soundKey(s))) return;
      const r = await bufferFor(ctx, s);
      if (r) readySounds.set(soundKey(s), r);
    })
  );
  return ctx;
}

/** Queue a loaded sound at an exact audio-clock time. */
export function scheduleSound(when: number, sound: ClipSound): void {
  const r = readySounds.get(soundKey(sound));
  if (r) playBuffer(getContext(), r.buffer, { when, rate: r.rate, gain: r.gain, duration: sound.dur });
}

/** The last moments of real output, for drawing. Values run from -1 to 1. */
export function readWaveform(into: Float32Array<ArrayBuffer>): boolean {
  if (!analyser) return false;
  analyser.getFloatTimeDomainData(into);
  return true;
}

/** Tap the hand when a click is heard. Stopping the sound cancels it. */
function buzzAt(when: number) {
  scheduleAudioTimeout(() => buzz("beat"), Math.max(0, (when - heardTime()) * 1000));
}

/** Queue a click at an exact audio-clock time. Call loadClicks() first. */
export function scheduleClick(when: number, sound: "woodblock" | "clave" = "clave", gain = 0.9): void {
  const buffer = percBuffers.get(sound);
  if (!buffer) return;
  playBuffer(getContext(), buffer, { when, gain });
  buzzAt(when);
}

export async function playPianoNote(frequency: number, duration: number = 0.8) {
  await playFromBank(pianoBuffers, PIANO_NOTES, "piano", frequency, Math.max(duration, 0.55), 0.92, "piano");
}

export async function playSuccessSound() {
  const generation = playbackGeneration;
  [523.25, 659.25, 783.99].forEach((freq, index) => {
    scheduleAudioTimeout(() => {
      if (generation === playbackGeneration) void playPianoNote(freq, 0.45);
    }, index * 80);
  });
}

export async function playErrorSound() {
  await playPianoNote(196, 0.4);
}

export async function playViolinNote(frequency: number, duration: number = 0.8) {
  await playFromBank(violinBuffers, VIOLIN_NOTES, "violin", frequency, duration, 0.88, "violin");
}

export async function playFluteNote(frequency: number, duration: number = 0.7) {
  await playFromBank(fluteBuffers, FLUTE_NOTES, "flute", frequency, duration, 0.88, "flute");
}

export async function playSynthNote(frequency: number, duration: number = 0.4) {
  await playViolinNote(frequency, duration);
}

export async function playMarimbaNote(frequency: number, duration: number = 0.3) {
  await playFromBank(
    marimbaBuffers,
    MARIMBA_NOTES,
    "marimba",
    frequency,
    Math.max(duration, 0.45),
    0.9,
    "marimba"
  );
}

async function playPerc(name: string, gain: number, duration: number) {
  const ctx = await unlockAudio();
  const buffer =
    percBuffers.get(name) ?? (await loadOne(ctx, percBuffers, name, `/samples/percussion/${name}.mp3`));
  if (!buffer) {
    lastPlay = `${name}:missing`;
    return;
  }
  playBuffer(ctx, buffer, { gain, duration });
  lastPlay = name;
}

export async function playKick() {
  await playPerc("kick", 0.95, 0.7);
}

export async function playSnare() {
  await playPerc("snare", 0.9, 0.5);
}

export async function playHiHat() {
  const ctx = await unlockAudio();
  const iowa =
    percBuffers.get("iowa-hihat") ??
    (await loadOne(ctx, percBuffers, "iowa-hihat", "/samples/percussion/iowa-hihat.mp3"));
  const fallback =
    iowa ??
    percBuffers.get("hihat") ??
    (await loadOne(ctx, percBuffers, "hihat", "/samples/percussion/hihat.mp3"));
  if (!fallback) {
    lastPlay = "hihat:missing";
    return;
  }
  playBuffer(ctx, fallback, { gain: 0.7, duration: 0.28 });
  lastPlay = iowa ? "iowa-hihat" : "hihat";
}

export async function playMetronomeBeats(bpm: number, count: number, onBeat?: (i: number) => void) {
  const generation = playbackGeneration;
  const interval = (60 / bpm) * 1000;
  for (let i = 0; i < count; i++) {
    if (generation !== playbackGeneration) return;
    onBeat?.(i);
    void playClickSound(i === 0 ? 1000 : 800, 0.08);
    if (i < count - 1) await waitForAudio(interval);
  }
}

export async function playNoteSequence(
  frequencies: number[],
  gapMs = 400,
  playFn: (f: number) => Promise<void> = playPianoNote
) {
  const generation = playbackGeneration;
  for (let i = 0; i < frequencies.length; i++) {
    if (generation !== playbackGeneration) return;
    if (i > 0) await waitForAudio(gapMs);
    if (generation !== playbackGeneration) return;
    await playFn(frequencies[i]!);
  }
}

export async function playDynamicNote(
  frequency: number,
  startVolume: number,
  endVolume: number,
  duration = 1.2
) {
  const ctx = await unlockAudio();
  const sample = nearestNote(frequency, PIANO_NOTES);
  const buffer =
    pianoBuffers.get(sample.name) ??
    (await loadOne(ctx, pianoBuffers, sample.name, `/samples/piano/${sample.name}.mp3`));
  if (!buffer) {
    lastPlay = "dynamic:missing";
    return;
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = frequency / frequencyFromMidi(sample.midi);
  source.connect(gain);
  gain.connect(destination());
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(Math.max(0.001, startVolume), now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, endVolume), now + duration);
  gain.gain.linearRampToValueAtTime(0.001, now + duration + 0.08);
  const voice: Voice = {
    stop: (when) => {
      try {
        source.stop(when);
      } catch {
        // Already stopped.
      }
    },
  };
  activeVoices.add(voice);
  source.onended = () => activeVoices.delete(voice);
  source.start(now);
  source.stop(now + duration + 0.12);
  lastPlay = `dynamic:${sample.name}`;
  window.setTimeout(measurePeak, 80);
}
