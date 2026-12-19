import type { LabId } from "./labs";

export const PHOTOS = {
  mozartKrafft: "/photos/mozart-krafft.jpg",
  mozartLange: "/photos/mozart-lange.jpg",
  mozartAutograph: "/photos/mozart-autograph.png",
  pianoStage: "/photos/piano-stage.jpg",
  pianoKeys: "/photos/piano-keys.jpg",
  pianoKeysClose: "/photos/piano-keys-close.jpg",
  pianoKeyboard: "/photos/piano-keyboard-2.jpg",
  pianoKeyboardFront: "/photos/piano-keyboard-3.jpg",
  pianoHandsScore: "/photos/piano-hands-score.jpg",
  pianoHandsBw: "/photos/piano-hands-bw.jpg",
  cristofori: "/photos/cristofori-piano.jpg",
  metronome: "/photos/maelzel-metronome.jpg",
  snare: "/photos/snare-drum-met.jpg",
  violin: "/photos/violin-met.jpg",
} as const;

export const LAB_PHOTOS: Record<LabId, string> = {
  rhythm: PHOTOS.snare,
  pitch: PHOTOS.pianoHandsBw,
  "sound-design": PHOTOS.pianoKeys,
  pattern: PHOTOS.mozartAutograph,
  harmony: PHOTOS.pianoHandsScore,
  creativity: PHOTOS.cristofori,
  tempo: PHOTOS.metronome,
  intervals: PHOTOS.violin,
  dynamics: PHOTOS.pianoStage,
  memory: PHOTOS.mozartLange,
  scales: PHOTOS.pianoKeysClose,
  groove: PHOTOS.snare,
};
