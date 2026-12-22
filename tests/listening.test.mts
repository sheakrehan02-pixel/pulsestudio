import assert from "node:assert/strict";
import { test } from "node:test";
import { computeScoresFromAnswers, getRecommendedLabs, mergeSkillScores, type AssessmentQuestion, type SkillScores } from "../lib/assessment.ts";
import { currentStreak, daysBetween, localDay, nextStreak } from "../lib/days.ts";
import { challengeGrid, checkGrid, copyGrid, PRESETS } from "../lib/patterns.ts";
import { getPretestQuestions, getWeeklyCheckQuestions, INTERVALS, makeQuestion, QUESTION_KINDS, type Clip } from "../lib/questions.ts";

const flat: SkillScores = { rhythm: 50, pitch: 50, sound: 50, structure: 50, harmony: 50, creativity: 50 };
const freqs = (c: Clip) => c.events.map((e) => ("freq" in e.sound ? e.sound.freq : 0));
const semis = (a: number, b: number) => Math.round(12 * Math.log2(b / a));
const chosen = (q: AssessmentQuestion) => q.clips![q.correctIndex!]!;
const others = (q: AssessmentQuestion) => q.clips!.filter((_, i) => i !== q.correctIndex);
const many = (kind: string, fn: (q: AssessmentQuestion) => void) => { for (let i = 0; i < 300; i++) fn(makeQuestion(kind)); };

test("tempo: the keyed clip really is faster or slower", () => many("tempo", (q) => {
  const gap = (c: Clip) => c.events[1]!.at - c.events[0]!.at;
  const [a, b] = [gap(chosen(q)), gap(others(q)[0]!)];
  assert.ok(q.prompt.includes("faster") ? a < b : a > b);
}));

test("pitch: the keyed note really is higher or lower", () => many("higher", (q) => {
  const [a, b] = [freqs(chosen(q))[0]!, freqs(others(q)[0]!)[0]!];
  assert.ok(q.prompt.includes("higher") ? a > b : a < b);
}));

test("interval: the sound matches the keyed name", () => many("interval", (q) => {
  const [a, b] = freqs(q.clips![0]!);
  assert.equal(INTERVALS.find((i) => i.semitones === semis(a!, b!))!.name, q.options![q.correctIndex!]);
}));

test("timbre: the keyed clip is the named instrument and no decoy is", () => many("timbre", (q) => {
  const name = q.prompt.match(/the (\w+)\?/)![1];
  assert.equal(chosen(q).events[0]!.sound.kind, name);
  assert.ok(others(q).every((c) => c.events[0]!.sound.kind !== name));
}));

test("louder: gain matches the key and nothing clips", () => many("louder", (q) => {
  const [a, b] = [chosen(q).events[0]!.sound.gain!, others(q)[0]!.events[0]!.sound.gain!];
  assert.ok(q.prompt.includes("louder") ? a > b : a < b);
  assert.ok(Math.max(a, b) < 1);
}));

test("minor chords are minor, not diminished", () => many("minor", (q) => {
  const shape = (c: Clip) => { const f = freqs(c); return [semis(f[0]!, f[1]!), semis(f[0]!, f[2]!)].join(); };
  assert.equal(shape(chosen(q)), q.prompt.includes("minor") ? "3,7" : "4,7");
}));

test("cadence: the keyed clip ends on the chord it began with", () => many("cadence", (q) => {
  const home = (c: Clip) => { const f = freqs(c); return Math.abs(f[0]! - f[f.length - 4]!) < 0.01; };
  assert.ok(home(chosen(q)) && !home(others(q)[0]!));
}));

test("same or different is keyed from the actual hits", () => many("same", (q) => {
  const [a, b] = q.clips!.map((c) => JSON.stringify(c.events));
  assert.equal(a === b, q.options![q.correctIndex!] === "Same");
}));

test("the answer moves around", () => {
  for (const kind of QUESTION_KINDS) {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) { const q = makeQuestion(kind); if (q.correctIndex != null) seen.add(q.correctIndex); }
    if (seen.size) assert.ok(seen.size > 1, kind);
  }
});

test("pretest covers six areas twice; weekly check covers all and doubles the two weakest", () => {
  const count = (qs: AssessmentQuestion[], d: string) => qs.filter((q) => q.domain === d).length;
  const pre = getPretestQuestions();
  assert.equal(pre.length, 12);
  assert.equal(new Set(pre.map((q) => q.id)).size, 12);
  for (const d of Object.keys(flat)) assert.equal(count(pre, d), 2);
  const week = getWeeklyCheckQuestions({ ...flat, harmony: 20, sound: 30 });
  assert.equal(week.length, 8);
  assert.equal(count(week, "harmony"), 2);
  assert.equal(count(week, "sound"), 2);
  assert.equal(count(week, "pitch"), 1);
});

test("two questions never give 0 or 100, and untested areas are left alone", () => {
  const qs = [makeQuestion("higher", Math.random, "a"), makeQuestion("interval", Math.random, "b")];
  assert.deepEqual(computeScoresFromAnswers(qs, { a: { correct: true }, b: { correct: true } }).scores, { pitch: 75 });
  assert.deepEqual(computeScoresFromAnswers(qs, { a: { correct: false }, b: { correct: false } }).scores, { pitch: 25 });
  assert.equal(mergeSkillScores({ ...flat, rhythm: 100 }, { pitch: 75 }).rhythm, 100);
});

test("recommendations start with the weakest area, never the strongest", () => {
  const scores = { rhythm: 90, pitch: 80, sound: 70, structure: 60, harmony: 50, creativity: 45 };
  assert.deepEqual(getRecommendedLabs(scores, 3), ["creativity", "harmony", "pattern"]);
  assert.equal(getRecommendedLabs(scores, 1, ["creativity"])[0], "memory");
  assert.equal(new Set(getRecommendedLabs(scores, 12)).size, 12);
});

test("days and streaks follow the local calendar", () => {
  assert.equal(localDay(new Date(2026, 11, 21, 23, 30)), "2026-12-21");
  assert.equal(daysBetween("2026-03-07", "2026-03-09"), 2);
  assert.equal(nextStreak(4, "2026-12-20", "2026-12-21"), 5);
  assert.equal(nextStreak(4, "2026-12-21", "2026-12-21"), 4);
  assert.equal(nextStreak(4, "2026-12-18", "2026-12-21"), 1);
  assert.equal(currentStreak(4, "2026-12-20", "2026-12-21"), 4);
  assert.equal(currentStreak(4, "2026-12-19", "2026-12-21"), 0);
});

test("four on the floor has a kick on all four beats, and every preset has a backbeat", () => {
  const g = PRESETS[0]!.grid;
  assert.deepEqual([0, 4, 8, 12].map((i) => g.kick[i]), [true, true, true, true]);
  for (const p of PRESETS) {
    assert.ok(p.grid.snare[4] && p.grid.snare[12], p.name);
    for (const r of Object.values(p.grid)) assert.equal(r.length, 16);
  }
});

test("challenge check counts missing and extra hits", () => {
  const t = challengeGrid(2);
  assert.ok(checkGrid(copyGrid(t), t).right);
  const wrong = copyGrid(t);
  wrong.kick[0] = false;
  wrong.kick[1] = true;
  assert.deepEqual(checkGrid(wrong, t), { right: false, missing: 1, extra: 1 });
});
