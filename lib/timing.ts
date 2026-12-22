// Pure timing helpers. No browser APIs, so they can be unit tested.
// All times are in seconds on the Web Audio clock.

export type TapGrade = "perfect" | "close" | "off";

export interface TapJudgement {
  /** Negative means early, positive means late. */
  offsetMs: number;
  grade: TapGrade;
}

export const PERFECT_MS = 40;
export const CLOSE_MS = 90;

/** Compare a tap with the nearest beat, whether that beat is just behind or just ahead. */
export function judgeTap(tap: number, firstBeat: number, interval: number): TapJudgement {
  const beats = (tap - firstBeat) / interval;
  const nearest = Math.max(0, Math.round(beats));
  const offsetMs = (tap - (firstBeat + nearest * interval)) * 1000;
  const size = Math.abs(offsetMs);
  return { offsetMs, grade: size <= PERFECT_MS ? "perfect" : size <= CLOSE_MS ? "close" : "off" };
}

export interface TapSummary {
  meanMs: number;
  spreadMs: number;
}

/** Average lean (early or late) and steadiness (sample standard deviation). */
export function summarizeOffsets(offsetsMs: number[]): TapSummary | null {
  if (offsetsMs.length < 4) return null;
  const mean = offsetsMs.reduce((a, b) => a + b, 0) / offsetsMs.length;
  const variance = offsetsMs.reduce((a, b) => a + (b - mean) ** 2, 0) / (offsetsMs.length - 1);
  return { meanMs: mean, spreadMs: Math.sqrt(variance) };
}

export interface PatternScore {
  hits: number;
  missed: number;
  extra: number;
  /** 0 to 100. Extra taps count against you, so mashing does not work. */
  percent: number;
  /** For each slot in the pattern: was an expected note hit? null where a rest belongs. */
  slots: (boolean | null)[];
}

/** Match taps to expected notes one to one, closest pairs first. */
export function scorePattern(pattern: number[], taps: number[], start: number, step: number): PatternScore {
  const window = Math.min(0.12, step * 0.6);
  const expected = pattern.flatMap((on, i) => (on ? [{ slot: i, time: start + i * step }] : []));
  const pairs = expected
    .flatMap((note, n) => taps.map((tap, t) => ({ n, t, gap: Math.abs(tap - note.time) })))
    .filter((pair) => pair.gap <= window)
    .sort((a, b) => a.gap - b.gap);
  const usedNotes = new Set<number>();
  const usedTaps = new Set<number>();
  for (const { n, t } of pairs) {
    if (usedNotes.has(n) || usedTaps.has(t)) continue;
    usedNotes.add(n);
    usedTaps.add(t);
  }
  const hits = usedNotes.size;
  const extra = taps.length - usedTaps.size;
  const slots: (boolean | null)[] = pattern.map(() => null);
  expected.forEach((note, n) => (slots[note.slot] = usedNotes.has(n)));
  const total = expected.length + extra;
  return { hits, missed: expected.length - hits, extra, percent: total ? Math.round((100 * hits) / total) : 0, slots };
}

/** Pick the answer plus `count - 1` wrong options, all equally likely, in random order. */
export function quizOptions(answer: number, poolSize: number, count: number, random: () => number = Math.random): number[] {
  const shuffle = (items: number[]) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
  };
  const wrong = shuffle(Array.from({ length: poolSize }, (_, i) => i).filter((i) => i !== answer));
  return shuffle([answer, ...wrong.slice(0, count - 1)]);
}
