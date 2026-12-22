import type { LabId } from "./labs";
import type { Clip } from "./questions";

export type SkillDomain =
  | "rhythm"
  | "pitch"
  | "sound"
  | "structure"
  | "harmony"
  | "creativity";

export type SkillScores = Record<SkillDomain, number>;

export interface AssessmentQuestion {
  id: string;
  domain: SkillDomain;
  type: "clips" | "rhythm-tap" | "memory-sequence";
  prompt: string;
  /** Sounds played in order, for "clips" questions. */
  clips?: Clip[];
  options?: string[];
  correctIndex?: number;
  /** Tap: { bpm }. Memory: { notes, startsOn } as indices into C D E F G A. */
  meta?: Record<string, unknown>;
}

export interface AssessmentResult {
  /** Only the areas that were actually asked about. */
  scores: Partial<SkillScores>;
  completedAt: number;
  totalCorrect: number;
  totalQuestions: number;
}

export interface WeeklyCheckRecord {
  weekKey: string;
  date: string;
  scores: SkillScores;
  delta: Partial<SkillScores>;
  totalCorrect: number;
  totalQuestions: number;
}

export const DOMAIN_LABELS: Record<SkillDomain, string> = {
  rhythm: "Rhythm & Timing",
  pitch: "Pitch & Ear Training",
  sound: "Sound Design",
  structure: "Patterns & Structure",
  harmony: "Harmony & Chords",
  creativity: "Musical Memory",
};

export const DOMAIN_TO_LABS: Record<SkillDomain, LabId[]> = {
  rhythm: ["rhythm", "tempo", "groove"],
  pitch: ["pitch", "intervals", "scales"],
  sound: ["sound-design", "dynamics"],
  structure: ["pattern"],
  harmony: ["harmony"],
  creativity: ["creativity", "memory"],
};

export const LAB_TO_DOMAIN: Record<LabId, SkillDomain> = {
  rhythm: "rhythm",
  tempo: "rhythm",
  groove: "rhythm",
  pitch: "pitch",
  intervals: "pitch",
  scales: "pitch",
  "sound-design": "sound",
  dynamics: "sound",
  pattern: "structure",
  harmony: "harmony",
  creativity: "creativity",
  memory: "creativity",
};

export function getDefaultSkillScores(): SkillScores {
  return {
    rhythm: 50,
    pitch: 50,
    sound: 50,
    structure: 50,
    harmony: 50,
    creativity: 50,
  };
}

export function getISOWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/**
 * Turn answers into 0-100 scores.
 *
 * Two questions cannot show that someone is a 0 or a 100, so each area starts
 * with one imaginary right and one imaginary wrong answer. Two out of two gives
 * 75, one gives 50, none gives 25, and more questions move it further.
 */
export function computeScoresFromAnswers(
  questions: AssessmentQuestion[],
  answers: Record<string, { correct: boolean; accuracy?: number }>
): AssessmentResult {
  const totals: Partial<Record<SkillDomain, { sum: number; count: number }>> = {};
  let totalCorrect = 0;
  for (const q of questions) {
    const ans = answers[q.id];
    if (!ans) continue;
    const t = (totals[q.domain] ??= { sum: 0, count: 0 });
    t.sum += ans.correct ? 1 : 0;
    t.count += 1;
    if (ans.correct) totalCorrect += 1;
  }
  const scores: Partial<SkillScores> = {};
  for (const [domain, t] of Object.entries(totals) as [SkillDomain, { sum: number; count: number }][]) {
    scores[domain] = Math.round((100 * (t.sum + 1)) / (t.count + 2));
  }
  return { scores, completedAt: Date.now(), totalCorrect, totalQuestions: questions.length };
}

/** Blend new scores into old ones. Areas that were not tested keep their old score. */
export function mergeSkillScores(
  existing: SkillScores,
  incoming: Partial<SkillScores>,
  weight = 0.5
): SkillScores {
  const merged = { ...existing };
  for (const [domain, score] of Object.entries(incoming) as [SkillDomain, number][]) {
    merged[domain] = Math.round(existing[domain] * (1 - weight) + score * weight);
  }
  return merged;
}

export function getWeakestDomains(scores: SkillScores, count = 3): SkillDomain[] {
  return (Object.entries(scores) as [SkillDomain, number][])
    .sort((a, b) => a[1] - b[1])
    .slice(0, count)
    .map(([d]) => d);
}

/**
 * Weakest area first, one lab from each area before a second from any.
 * Within an area, the lab you used longest ago comes first.
 * recentLabIds is ordered from most to least recent.
 */
export function getRecommendedLabs(
  scores: SkillScores,
  count = 3,
  recentLabIds: LabId[] = []
): LabId[] {
  const freshness = (id: LabId) => {
    const i = recentLabIds.indexOf(id);
    return i < 0 ? recentLabIds.length : i;
  };
  const queues = getWeakestDomains(scores, 6).map((d) =>
    [...DOMAIN_TO_LABS[d]].sort((a, b) => freshness(b) - freshness(a))
  );
  const labs: LabId[] = [];
  for (let round = 0; labs.length < count && round < 3; round++) {
    for (const queue of queues) {
      const lab = queue[round];
      if (lab && labs.length < count) labs.push(lab);
    }
  }
  return labs;
}

export function getScoreDelta(
  before: SkillScores,
  after: SkillScores
): Partial<SkillScores> {
  const delta: Partial<SkillScores> = {};
  for (const domain of Object.keys(before) as SkillDomain[]) {
    delta[domain] = after[domain] - before[domain];
  }
  return delta;
}

export function getSkillLevelLabel(score: number): string {
  if (score >= 85) return "Expert";
  if (score >= 70) return "Advanced";
  if (score >= 50) return "Intermediate";
  if (score >= 30) return "Developing";
  return "Beginner";
}
