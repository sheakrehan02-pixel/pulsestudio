# Changelog

## December 21, 2026

**Rhythm Lab, rebuilt**
- Beats now run on the audio clock instead of a page timer, so they do not drift.
- Taps are compared with the nearest beat. Before, a tap slightly early was marked "off".
- You see how early or late each tap was in milliseconds, plus your average lean and steadiness.
- "Copy a rhythm" now plays a pattern, listens to yours, and scores it. Extra taps count against you.
- The "Eighth Notes" pattern was really sixteenth notes. Fixed.

**Fairness fixes in other labs**
- Interval Lab no longer shows the answer in the height of its bars.
- Pitch Lab's "Find the Note" no longer prints the note you are meant to find.
- Groove quiz: "Shuffle" used to appear only when it was the answer. Wrong options are now random.
- Tempo Lab gives one reward per round, not one per tap.
- The pretest needs your tempo within 10% to count as correct. It used to accept 30%.

**Everywhere you tap**
- Taps register on press instead of release.
- Clicks and grooves stop when you leave the page.

**Under the hood**
- `lib/timing.ts` holds the scoring rules with unit tests. Run `npm test`.
