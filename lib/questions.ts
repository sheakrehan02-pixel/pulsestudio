// Listening questions, generated fresh each time.
// Every answer is decided by the sound that is built here, never by the wording,
// so tests/questions.test.mts can read the audio events and check the key.

import type { AssessmentQuestion, SkillDomain, SkillScores } from "./assessment";

export type Sound =
  | { kind: "piano" | "violin" | "flute" | "marimba"; freq: number; gain?: number; dur?: number }
  | { kind: "kick" | "snare" | "hat" | "click"; gain?: number };

export interface Clip {
  events: { at: number; sound: Sound }[];
  /** Seconds, including the tail before the next clip. */
  length: number;
}

type Rng = () => number;
type Maker = (rng: Rng) => Omit<AssessmentQuestion, "id">;

const ORDER = ["First", "Second", "Third"];
const pick = <T,>(list: T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;
const between = (lo: number, hi: number, rng: Rng) => lo + Math.floor(rng() * (hi - lo + 1));
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

function shuffled<T>(list: T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Put the right clip and the decoys in random order and note where the right one landed. */
function which(right: Clip, decoys: Clip[], rng: Rng) {
  const order = shuffled([right, ...decoys], rng);
  return { clips: order, options: ORDER.slice(0, order.length), correctIndex: order.indexOf(right) };
}

const clicks = (bpm: number, count = 6): Clip => ({
  events: Array.from({ length: count }, (_, i) => ({ at: (i * 60) / bpm, sound: { kind: "click" as const } })),
  length: (count * 60) / bpm,
});
const note = (m: number, gain = 0.9): Clip => ({ events: [{ at: 0, sound: { kind: "piano", freq: midi(m), gain, dur: 1 } }], length: 1.1 });
const chord = (notes: number[], at = 0, dur = 1.3) => notes.map((m) => ({ at, sound: { kind: "piano" as const, freq: midi(m), gain: 0.5, dur } }));

const STEP = 0.25; // an eighth note at 120 BPM
function drums(kick: number[], snare: number[], pulse = false): Clip {
  const hits = (row: number[], kind: "kick" | "snare") => row.flatMap((on, i) => (on ? [{ at: i * STEP, sound: { kind } }] : []));
  const beat = pulse ? [0, 2, 4, 6].map((i) => ({ at: i * STEP, sound: { kind: "hat" as const, gain: 0.35 } })) : [];
  return { events: [...hits(kick, "kick"), ...hits(snare, "snare"), ...beat], length: 8 * STEP + 0.2 };
}

export const INTERVALS = [
  { name: "Minor 2nd", semitones: 1 },
  { name: "Major 2nd", semitones: 2 },
  { name: "Minor 3rd", semitones: 3 },
  { name: "Major 3rd", semitones: 4 },
  { name: "Perfect 4th", semitones: 5 },
  { name: "Perfect 5th", semitones: 7 },
  { name: "Octave", semitones: 12 },
];

const makers: Record<string, { domain: SkillDomain; make: Maker }> = {
  tap: {
    domain: "rhythm",
    make: (rng) => ({ domain: "rhythm", type: "rhythm-tap", prompt: "Listen to the beat, then keep it going", meta: { bpm: between(18, 30, rng) * 4 } }),
  },
  tempo: {
    domain: "rhythm",
    make: (rng) => {
      const slow = between(80, 110, rng);
      const fast = Math.round(slow * (1.12 + rng() * 0.18));
      const askFaster = rng() < 0.5;
      const q = askFaster ? which(clicks(fast), [clicks(slow)], rng) : which(clicks(slow), [clicks(fast)], rng);
      return { domain: "rhythm", type: "clips", prompt: `Which clip is ${askFaster ? "faster" : "slower"}?`, ...q };
    },
  },
  higher: {
    domain: "pitch",
    make: (rng) => {
      const low = between(55, 72, rng);
      const high = low + between(1, 4, rng);
      const askHigher = rng() < 0.5;
      const q = askHigher ? which(note(high), [note(low)], rng) : which(note(low), [note(high)], rng);
      return { domain: "pitch", type: "clips", prompt: `Which note is ${askHigher ? "higher" : "lower"}?`, ...q };
    },
  },
  interval: {
    domain: "pitch",
    make: (rng) => {
      const four = shuffled(INTERVALS, rng).slice(0, 4).sort((a, b) => a.semitones - b.semitones);
      const target = pick(four, rng);
      const root = between(55, 65, rng);
      const clip: Clip = {
        events: [0, target.semitones].map((s, i) => ({ at: i * 0.7, sound: { kind: "piano", freq: midi(root + s), dur: 0.9 } })),
        length: 1.8,
      };
      return { domain: "pitch", type: "clips", prompt: "How far apart are these two notes?", clips: [clip], options: four.map((f) => f.name), correctIndex: four.indexOf(target) };
    },
  },
  timbre: {
    domain: "sound",
    make: (rng) => {
      const kinds = shuffled(["piano", "violin", "flute", "marimba"] as const as unknown as ("piano" | "violin" | "flute" | "marimba")[], rng).slice(0, 3);
      const target = kinds[0]!;
      const clip = (kind: (typeof kinds)[number]): Clip => ({ events: [{ at: 0, sound: { kind, freq: 440, dur: 1 } }], length: 1.2 });
      return { domain: "sound", type: "clips", prompt: `Which clip is the ${target}?`, ...which(clip(target), kinds.slice(1).map(clip), rng) };
    },
  },
  louder: {
    domain: "sound",
    make: (rng) => {
      const m = between(57, 69, rng);
      const soft = 0.2 + rng() * 0.15;
      const loud = soft * (1.6 + rng() * 0.6);
      const askLoud = rng() < 0.5;
      const q = askLoud ? which(note(m, loud), [note(m, soft)], rng) : which(note(m, soft), [note(m, loud)], rng);
      return { domain: "sound", type: "clips", prompt: `Which note is ${askLoud ? "louder" : "softer"}?`, ...q };
    },
  },
  same: {
    domain: "structure",
    make: (rng) => {
      const kick = [1, 0, rng() < 0.5 ? 1 : 0, 0, 1, rng() < 0.5 ? 1 : 0, 0, 0];
      const snare = [0, 0, 0, rng() < 0.5 ? 1 : 0, 0, 0, 1, rng() < 0.5 ? 1 : 0];
      const other = [...kick];
      const same = rng() < 0.5;
      if (!same) {
        const i = pick([2, 3, 5, 7].filter((s) => !snare[s]), rng);
        other[i] = other[i] ? 0 : 1;
      }
      return { domain: "structure", type: "clips", prompt: "Are these two rhythms the same?", clips: [drums(kick, snare), drums(other, snare)], options: ["Same", "Different"], correctIndex: same ? 0 : 1 };
    },
  },
  backbeat: {
    domain: "structure",
    make: (rng) => {
      const right = drums([1, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0], true);
      const decoy = pick([
        drums([0, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0, 0, 0], true),
        drums([1, 0, 1, 0, 0, 0, 1, 0], [0, 0, 0, 0, 1, 0, 0, 0], true),
      ], rng);
      return { domain: "structure", type: "clips", prompt: "Count 1-2-3-4. Which clip has the snare on 2 and 4?", ...which(right, [decoy], rng) };
    },
  },
  offbeat: {
    domain: "structure",
    make: (rng) => {
      const right = drums([0, 1, 0, 1, 0, 1, 0, 1], Array(8).fill(0), true);
      const decoy = drums([1, 0, 1, 0, 1, 0, 1, 0], Array(8).fill(0), true);
      return { domain: "structure", type: "clips", prompt: "The quiet hi-hat is the beat. In which clip does the drum fall between the beats?", ...which(right, [decoy], rng) };
    },
  },
  minor: {
    domain: "harmony",
    make: (rng) => {
      const root = between(55, 64, rng);
      const build = (third: number): Clip => ({ events: chord([root, root + third, root + 7]), length: 1.5 });
      const askMinor = rng() < 0.5;
      const q = askMinor ? which(build(3), [build(4)], rng) : which(build(4), [build(3)], rng);
      return { domain: "harmony", type: "clips", prompt: askMinor ? "Which chord is minor (darker)?" : "Which chord is major (brighter)?", ...q };
    },
  },
  cadence: {
    domain: "harmony",
    make: (rng) => {
      const k = between(48, 53, rng);
      const I = [k, k + 7, k + 12, k + 16];
      const IV = [k + 5, k + 9, k + 12, k + 17];
      const V = [k + 7, k + 11, k + 14, k + 19];
      const line = (chords: number[][]): Clip => ({ events: chords.flatMap((c, i) => chord(c, i * 0.75, i === chords.length - 1 ? 1.5 : 0.8)), length: chords.length * 0.75 + 1 });
      return { domain: "harmony", type: "clips", prompt: "Which clip sounds finished, as if it came home?", ...which(line([I, IV, V, I]), [line([I, IV, I, V])], rng) };
    },
  },
  recall: {
    domain: "creativity",
    make: (rng) => {
      const notes = [between(0, 5, rng)];
      const length = pick([4, 5], rng);
      while (notes.length < length) {
        const next = between(0, 5, rng);
        if (next !== notes[notes.length - 1]) notes.push(next);
      }
      return { domain: "creativity", type: "memory-sequence", prompt: "Listen, then play it back", meta: { notes, startsOn: notes[0] } };
    },
  },
};

export const QUESTION_KINDS = Object.keys(makers);

export function makeQuestion(kind: string, rng: Rng = Math.random, id = kind): AssessmentQuestion {
  return { id, ...makers[kind]!.make(rng) };
}

function drawFor(domain: SkillDomain, count: number, rng: Rng): AssessmentQuestion[] {
  const kinds = shuffled(QUESTION_KINDS.filter((k) => makers[k]!.domain === domain), rng);
  return Array.from({ length: count }, (_, i) => makeQuestion(kinds[i % kinds.length]!, rng, `${domain}-${i}`));
}

/** Two questions in each of six areas. */
export function getPretestQuestions(rng: Rng = Math.random): AssessmentQuestion[] {
  const domains: SkillDomain[] = ["rhythm", "pitch", "sound", "structure", "harmony", "creativity"];
  return shuffled(domains.flatMap((d) => drawFor(d, 2, rng)), rng);
}

/** Eight questions: every area once, and the two weakest twice. */
export function getWeeklyCheckQuestions(scores: SkillScores, rng: Rng = Math.random): AssessmentQuestion[] {
  const byNeed = (Object.keys(scores) as SkillDomain[]).sort((a, b) => scores[a] - scores[b]);
  return shuffled(byNeed.flatMap((d, i) => drawFor(d, i < 2 ? 2 : 1, rng)), rng);
}
