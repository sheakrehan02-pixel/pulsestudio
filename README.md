# PulseStudio

A browser practice room for rhythm, pitch, harmony, and listening.

Live site: [https://pulsestudio-pi.vercel.app](https://pulsestudio-pi.vercel.app)

This is a front-end prototype. Progress stays in `localStorage`. There is no account system, backend, or classroom roster.

## What it does

- Twelve short labs: rhythm, pitch, sound design, pattern, harmony, creativity, tempo, intervals, dynamics, memory, scales, and groove
- A 12-question listening pretest that recommends labs
- Local XP, streaks, and a weekly check
- Piano playback from University of Iowa Steinway B samples
- Drum, woodblock, and clave hits from public recordings
- Photographs of Mozart, a concert-hall Steinway, piano hands, a Maelzel metronome, and museum instruments

Every sound is a recording. Flute and violin come from only two or three recorded notes that are shifted in pitch, so they sound less natural far from A4.

## On the iPhone

The `ios/` folder is a Capacitor project. `RELEASE_IOS.md` has the whole route to the App Store, and
`APP_STORE_LISTING.md` has the listing text. Publishing needs an adult's Apple Developer account.

## Stack

- Next.js (App Router) with static export
- TypeScript
- Tailwind CSS
- Web Audio API with decoded MP3 samples
- Blender loops for the piano and metronome shots

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test        # scoring, listening questions, streaks and patterns
npm run build
```

Privacy: nothing is collected. The pages are at `/privacy` and `/support`.

Recent changes are in [CHANGELOG.md](./CHANGELOG.md).

## Credits

Photographs, manuscript, samples, and licenses are listed in [CREDITS.md](./CREDITS.md) and on the in-app `/credits` page.

## How the listening questions work

`lib/questions.ts` builds each question from sound events and sets the answer from those events, in random order. The tests read the events back and check, for example, that a chord keyed as minor really has a minor third and a perfect fifth.

Two questions per area is a rough guess, so scores are pulled toward the middle: two right gives 75, not 100. Areas that a weekly check skips keep their old score.

## How timing works

Clicks are scheduled ahead on the Web Audio clock. Each tap is read on press, corrected for reported output delay, and compared with the nearest beat: within 40 ms is on the beat, within 90 ms is close. Bluetooth headphones can add delay the browser does not report, so wired sound or speakers give fairer numbers.

## Limits

- No user accounts or cloud sync
- No MIDI input
- Dynamics are volume only. One recording per piano note cannot show how a hard strike changes the tone
- Pitch is matched by ear against recorded samples, not a microphone
- On the iPhone the app works with no connection, taps your hand on the beat, and can remind you daily. In a browser it does none of those
