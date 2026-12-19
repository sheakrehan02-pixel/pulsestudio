// Sample-based audio engine with immediate playback and a hard stop.
// Piano: University of Iowa Musical Instrument Samples, Steinway B, mf, Lawrence Fritts.
// Percussion: Wikimedia Commons drum-kit recordings and Iowa woodblock/clave.

type Voice = {
  stop: (when?: number) => void;
};

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let samplesReady: Promise<void> | null = null;
let playbackGeneration = 0;

const pianoBuffers = new Map<string, AudioBuffer>();
const percBuffers = new Map<string, AudioBuffer>();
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
    masterGain.connect(audioContext.destination);
  }
  return audioContext;
}

function destination(): AudioNode {
  getContext();
  return masterGain!;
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
    scheduleAudioTimeout(() => {
      resolve();
    }, ms);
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
  if (masterGain && ctx) {
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
  }

  activeVoices.forEach((voice) => {
    try {
      voice.stop(now + 0.05);
    } catch {
      // Already stopped.
    }
  });
  activeVoices.clear();

  if (masterGain && ctx) {
    masterGain.gain.setValueAtTime(1, now + 0.06);
  }
}

export async function initAudioContext(): Promise<AudioContext> {
  const ctx = getContext();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  if (!samplesReady) {
    samplesReady = loadSamples(ctx);
  }
  return ctx;
}

export function preloadAudio(): void {
  if (typeof window === "undefined") return;
  void initAudioContext().then(() => samplesReady);
}

async function decodeUrl(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function loadSamples(ctx: AudioContext): Promise<void> {
  const pianoJobs = PIANO_NOTES.map(async ({ name }) => {
    const buf = await decodeUrl(ctx, `/samples/piano/${name}.mp3`);
    if (buf) pianoBuffers.set(name, buf);
  });

  const percNames = ["kick", "snare", "hihat", "woodblock", "clave", "iowa-hihat"] as const;
  const percJobs = percNames.map(async (name) => {
    const buf = await decodeUrl(ctx, `/samples/percussion/${name}.mp3`);
    if (buf) percBuffers.set(name, buf);
  });

  await Promise.all([...pianoJobs, ...percJobs]);
}

function trackVoice(voice: Voice) {
  activeVoices.add(voice);
}

function playBuffer(
  ctx: AudioContext,
  buffer: AudioBuffer,
  options: { rate?: number; gain?: number; duration?: number } = {}
) {
  const source = ctx.createBufferSource();
  const gainNode = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = options.rate ?? 1;
  source.connect(gainNode);
  gainNode.connect(destination());

  const now = ctx.currentTime;
  const peak = options.gain ?? 0.85;
  const natural = buffer.duration / (options.rate ?? 1);
  const duration = Math.min(options.duration ?? natural, natural);
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  const fadeAt = Math.max(now + 0.03, now + duration - 0.08);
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
  trackVoice(voice);
  source.onended = () => activeVoices.delete(voice);
  source.start(now);
  source.stop(now + duration + 0.02);
}

function nearestPianoSample(frequency: number): { name: string; midi: number } {
  const midi = midiFromFrequency(frequency);
  let best = PIANO_NOTES[0]!;
  let bestDist = Math.abs(best.midi - midi);
  for (const note of PIANO_NOTES) {
    const dist = Math.abs(note.midi - midi);
    if (dist < bestDist) {
      best = note;
      bestDist = dist;
    }
  }
  return best;
}

function playOscillator(
  frequency: number,
  duration: number,
  volume = 0.2,
  type: OscillatorType = "triangle"
) {
  const ctx = getContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(destination());
  osc.frequency.value = frequency;
  osc.type = type;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  const voice: Voice = {
    stop: (when) => {
      try {
        osc.stop(when);
      } catch {
        // Already stopped.
      }
    },
  };
  trackVoice(voice);
  osc.onended = () => activeVoices.delete(voice);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export async function playClickSound(frequency: number = 800, duration: number = 0.1) {
  const ctx = await initAudioContext();
  const wood = percBuffers.get(frequency >= 900 ? "clave" : "woodblock");
  if (wood) {
    playBuffer(ctx, wood, { gain: 0.7, duration: Math.max(duration, 0.16) });
    return;
  }
  playOscillator(frequency, Math.max(duration, 0.08), 0.16, "square");
}

export async function playPianoNote(frequency: number, duration: number = 0.8) {
  const ctx = await initAudioContext();
  const sample = nearestPianoSample(frequency);
  const buffer = pianoBuffers.get(sample.name);
  if (!buffer) {
    playOscillator(frequency, Math.max(duration, 0.35), 0.18, "triangle");
    void samplesReady;
    return;
  }
  const rate = frequency / frequencyFromMidi(sample.midi);
  playBuffer(ctx, buffer, {
    rate,
    gain: 0.9,
    duration: Math.max(duration, 0.7),
  });
}

export async function playSuccessSound() {
  const generation = playbackGeneration;
  const frequencies = [523.25, 659.25, 783.99];
  frequencies.forEach((freq, index) => {
    scheduleAudioTimeout(() => {
      if (generation === playbackGeneration) void playPianoNote(freq, 0.45);
    }, index * 80);
  });
}

export async function playErrorSound() {
  await playPianoNote(196, 0.4);
}

export async function playSynthNote(frequency: number, duration: number = 0.4) {
  await initAudioContext();
  playOscillator(frequency, duration, 0.16, "sawtooth");
}

export async function playMarimbaNote(frequency: number, duration: number = 0.3) {
  await initAudioContext();
  playOscillator(frequency, duration, 0.28, "sine");
}

export async function playKick() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("kick");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.95, duration: 0.7 });
    return;
  }
  playOscillator(70, 0.18, 0.35, "sine");
}

export async function playSnare() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("snare");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.85, duration: 0.5 });
    return;
  }
  playOscillator(190, 0.1, 0.2, "triangle");
}

export async function playHiHat() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("iowa-hihat") ?? percBuffers.get("hihat");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.55, duration: 0.28 });
    return;
  }
  playOscillator(7000, 0.05, 0.08, "square");
}

export async function playWaveNote(
  frequency: number,
  waveType: OscillatorType = "sine",
  duration = 0.4,
  volume = 0.25
) {
  await initAudioContext();
  playOscillator(frequency, duration, volume, waveType);
}

export async function playMetronomeBeats(bpm: number, count: number, onBeat?: (i: number) => void) {
  const generation = playbackGeneration;
  const interval = (60 / bpm) * 1000;
  for (let i = 0; i < count; i++) {
    if (generation !== playbackGeneration) return;
    onBeat?.(i);
    void playClickSound(i === 0 ? 1000 : 800, 0.08);
    if (i < count - 1) {
      await waitForAudio(interval);
    }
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
    if (i > 0) {
      await waitForAudio(gapMs);
    }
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
  const ctx = await initAudioContext();
  const sample = nearestPianoSample(frequency);
  const buffer = pianoBuffers.get(sample.name);
  if (!buffer) {
    playOscillator(frequency, duration, Math.max(startVolume, endVolume), "sine");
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
  trackVoice(voice);
  source.onended = () => activeVoices.delete(voice);
  source.start(now);
  source.stop(now + duration + 0.12);
}
