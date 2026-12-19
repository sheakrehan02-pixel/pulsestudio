// Sample-based audio engine.
// Piano: University of Iowa Musical Instrument Samples, Steinway B, mf, Lawrence Fritts.
// Percussion: Wikimedia Commons drum-kit recordings and Iowa woodblock/clave.

let audioContext: AudioContext | null = null;
let samplesReady: Promise<void> | null = null;

const pianoBuffers = new Map<string, AudioBuffer>();
const percBuffers = new Map<string, AudioBuffer>();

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

export async function initAudioContext(): Promise<AudioContext> {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
  if (!samplesReady) {
    samplesReady = loadSamples(audioContext);
  }
  await samplesReady;
  return audioContext;
}

async function loadSamples(ctx: AudioContext): Promise<void> {
  const pianoJobs = PIANO_NOTES.map(async ({ name }) => {
    try {
      const res = await fetch(`/samples/piano/${name}.mp3`);
      if (!res.ok) return;
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      pianoBuffers.set(name, buf);
    } catch {
      // Keep going; oscillator fallback covers missing files.
    }
  });

  const percNames = ["kick", "snare", "hihat", "woodblock", "clave", "iowa-hihat"] as const;
  const percJobs = percNames.map(async (name) => {
    try {
      const res = await fetch(`/samples/percussion/${name}.mp3`);
      if (!res.ok) return;
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      percBuffers.set(name, buf);
    } catch {
      // Fallback oscillators remain available.
    }
  });

  await Promise.all([...pianoJobs, ...percJobs]);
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
  gainNode.connect(ctx.destination);

  const now = options.when ?? ctx.currentTime;
  const peak = options.gain ?? 0.85;
  const duration = options.duration ?? buffer.duration / (options.rate ?? 1);
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(peak, now + 0.008);
  gainNode.gain.setValueAtTime(peak, now + Math.max(0.02, duration - 0.08));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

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

async function playOscillatorFallback(frequency: number, duration: number, volume = 0.2) {
  const ctx = audioContext ?? (await initAudioContext());
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = "triangle";
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

export async function playClickSound(frequency: number = 800, duration: number = 0.1) {
  const ctx = await initAudioContext();
  const wood = percBuffers.get(frequency >= 900 ? "clave" : "woodblock");
  if (wood) {
    playBuffer(ctx, wood, { gain: 0.7, duration: Math.max(duration, 0.18) });
    return;
  }
  await playOscillatorFallback(frequency, duration, 0.18);
}

export async function playPianoNote(frequency: number, duration: number = 0.3) {
  const ctx = await initAudioContext();
  const sample = nearestPianoSample(frequency);
  const buffer = pianoBuffers.get(sample.name);
  if (!buffer) {
    await playOscillatorFallback(frequency, duration, 0.22);
    return;
  }
  const rate = frequency / frequencyFromMidi(sample.midi);
  playBuffer(ctx, buffer, {
    rate,
    gain: 0.9,
    duration: Math.max(duration, 0.35),
  });
}

export async function playSuccessSound() {
  const frequencies = [523.25, 659.25, 783.99];
  frequencies.forEach((freq, index) => {
    setTimeout(() => {
      void playPianoNote(freq, 0.35);
    }, index * 70);
  });
}

export async function playErrorSound() {
  await playPianoNote(196, 0.35);
}

export async function playSynthNote(frequency: number, duration: number = 0.4) {
  const ctx = await initAudioContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = "sawtooth";
  filter.type = "lowpass";
  filter.frequency.value = 2000;
  filter.Q.value = 2;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

export async function playMarimbaNote(frequency: number, duration: number = 0.3) {
  // Creativity Lab still offers a wooden mallet color; keep a short synthesized mallet
  // so the three instrument choices stay distinct from the sampled piano.
  const ctx = await initAudioContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = "sine";
  gain.gain.setValueAtTime(0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

export async function playKick() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("kick");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.95, duration: 0.7 });
    return;
  }
  await playOscillatorFallback(80, 0.18, 0.4);
}

export async function playSnare() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("snare");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.85, duration: 0.55 });
    return;
  }
  await playOscillatorFallback(200, 0.1, 0.25);
}

export async function playHiHat() {
  const ctx = await initAudioContext();
  const buffer = percBuffers.get("iowa-hihat") ?? percBuffers.get("hihat");
  if (buffer) {
    playBuffer(ctx, buffer, { gain: 0.55, duration: 0.28 });
    return;
  }
  await playOscillatorFallback(8000, 0.05, 0.12);
}

export async function playWaveNote(
  frequency: number,
  waveType: OscillatorType = "sine",
  duration = 0.4,
  volume = 0.25
) {
  const ctx = await initAudioContext();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = frequency;
  osc.type = waveType;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

export async function playMetronomeBeats(bpm: number, count: number, onBeat?: (i: number) => void) {
  const interval = (60 / bpm) * 1000;
  for (let i = 0; i < count; i++) {
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        onBeat?.(i);
        void playClickSound(i === 0 ? 1000 : 800, 0.08);
        resolve();
      }, i === 0 ? 0 : interval);
    });
  }
}

export async function playNoteSequence(
  frequencies: number[],
  gapMs = 400,
  playFn: (f: number) => Promise<void> = playPianoNote
) {
  for (let i = 0; i < frequencies.length; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, gapMs));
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
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = frequency;
    osc.type = "sine";
    gain.gain.setValueAtTime(startVolume, now);
    gain.gain.linearRampToValueAtTime(endVolume, now + duration);
    gain.gain.linearRampToValueAtTime(0.001, now + duration + 0.05);
    osc.start(now);
    osc.stop(now + duration + 0.1);
    return;
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = frequency / frequencyFromMidi(sample.midi);
  source.connect(gain);
  gain.connect(ctx.destination);
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(Math.max(0.001, startVolume), now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, endVolume), now + duration);
  gain.gain.linearRampToValueAtTime(0.001, now + duration + 0.08);
  source.start(now);
  source.stop(now + duration + 0.12);
}
