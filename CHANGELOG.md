# Changelog

## December 21, 2026, second pass

**The listening test was wrong, so it is new**
- The "minor chord" was a diminished chord. Two questions about chord progressions played the same clips whatever they asked. Several drum questions could be answered from the wording alone.
- Every question is now generated, its answer comes from the sound itself, and the right choice moves around. You must listen before you can answer.
- The tapping question checks steadiness as well as average speed.

**Scores that mean something**
- Lab quizzes counted only right answers, so anyone who kept clicking scored 90 or more. They now count first tries.
- Lab suggestions could put your strongest area first. Fixed.
- A weekly check no longer pulls down areas it did not ask about.
- Open but idle tabs no longer earn practice minutes.
- Streaks follow your own calendar day. They used to roll over at 6 PM Central in winter.

**Labs**
- Dynamics Lab never changed the volume, only the length of the note, and its quiz gave the answer away on screen. Rebuilt around a reference note.
- Pattern Lab plays on the audio clock, reacts to edits and tempo while playing, and stops when you leave. "Four on the floor" now has four kicks.
- Scales Lab quiz froze after one wrong answer. Fixed. "A Minor" started on C, so it is now called C Minor.
- Sound Design Lab draws the real waveform. The old one was a made-up curve.
- Memory Lab shows the right notes after a miss.
- Harmony Lab adds a bass note and stops its loop when you leave.

**Everywhere**
- Works offline after a first visit. The old service worker never saved anything.
- You can zoom the page on a phone. Tips and paper scraps no longer cover titles and buttons, and pale text is darker.
- Profile text describes what was measured and makes no claims about talent.
- Removed five unused files, including one with a made-up streak.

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
