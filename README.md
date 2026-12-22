# Music Lab

A browser practice room for rhythm, pitch, harmony, and listening.

Live site: [https://pulsestudio-pi.vercel.app](https://pulsestudio-pi.vercel.app)

This is a front-end prototype. Progress stays in `localStorage`. There is no account system, backend, or classroom roster.

## What it does

- Twelve short labs: rhythm, pitch, sound design, pattern, harmony, creativity, tempo, intervals, dynamics, memory, scales, and groove
- A listening pretest that recommends labs
- Local XP, streaks, and a weekly check
- Piano playback from University of Iowa Steinway B samples
- Drum, woodblock, and clave hits from public recordings
- Photographs of Mozart, a concert-hall Steinway, piano hands, a Maelzel metronome, and museum instruments

Sound Design Lab still uses oscillators on purpose, so waveform color stays audible. Creativity Lab keeps synthesized marimba and synth voices beside the sampled piano.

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
npm test        # rhythm scoring rules
npm run build
```

Recent changes are in [CHANGELOG.md](./CHANGELOG.md).

## Credits

Photographs, manuscript, samples, and licenses are listed in [CREDITS.md](./CREDITS.md) and on the in-app `/credits` page.

## How timing works

Clicks are scheduled ahead on the Web Audio clock. Each tap is read on press, corrected for reported output delay, and compared with the nearest beat: within 40 ms is on the beat, within 90 ms is close. Bluetooth headphones can add delay the browser does not report, so wired sound or speakers give fairer numbers.

## Limits

- No user accounts or cloud sync
- No MIDI input
- Pitch is matched by ear against recorded samples, not a microphone
- The iOS folder is a Capacitor shell, not an App Store release
