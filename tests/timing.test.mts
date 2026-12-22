import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeTap, quizOptions, scorePattern, summarizeOffsets } from "../lib/timing.ts";

test("a tap 20 ms early is as good as a tap 20 ms late", () => {
  const early = judgeTap(10.58, 10, 0.6);
  const late = judgeTap(10.62, 10, 0.6);
  assert.equal(early.grade, "perfect");
  assert.equal(late.grade, "perfect");
  assert.ok(Math.abs(early.offsetMs + 20) < 1e-6);
  assert.ok(Math.abs(late.offsetMs - 20) < 1e-6);
});

test("a tap halfway between beats is off", () => {
  assert.equal(judgeTap(10.3, 10, 0.6).grade, "off");
});

test("a tap before the first beat is judged against the first beat", () => {
  assert.ok(Math.abs(judgeTap(9.95, 10, 0.6).offsetMs + 50) < 1e-6);
});

test("summary separates lean from steadiness", () => {
  const s = summarizeOffsets([-30, -30, -30, -30])!;
  assert.equal(s.meanMs, -30);
  assert.equal(s.spreadMs, 0);
  assert.equal(summarizeOffsets([1, 2, 3]), null);
});

test("an exact copy scores 100 and silence scores 0", () => {
  const pattern = [1, 0, 0, 1, 0, 1, 0, 0];
  assert.equal(scorePattern(pattern, [5, 5.45, 5.75], 5, 0.15).percent, 100);
  assert.equal(scorePattern(pattern, [], 5, 0.15).percent, 0);
});

test("tapping every slot is punished", () => {
  const pattern = [1, 0, 0, 0, 1, 0, 0, 0];
  const everySlot = pattern.map((_, i) => i * 0.15);
  const s = scorePattern(pattern, everySlot, 0, 0.15);
  assert.equal(s.hits, 2);
  assert.equal(s.extra, 6);
  assert.equal(s.percent, 25);
});

test("one tap cannot count for two notes", () => {
  assert.equal(scorePattern([1, 1], [0.05], 0, 0.1).hits, 1);
});

test("every quiz option can appear as a wrong answer", () => {
  const seen = new Set<number>();
  for (let i = 0; i < 300; i++) quizOptions(0, 4, 3).forEach((o) => seen.add(o));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});
