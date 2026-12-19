"use client";

import { useState } from "react";
import { playPianoNote } from "@/lib/audio";

const WHITE_KEYS = [
  { note: "C", freq: 261.63 },
  { note: "D", freq: 293.66 },
  { note: "E", freq: 329.63 },
  { note: "F", freq: 349.23 },
  { note: "G", freq: 392.0 },
  { note: "A", freq: 440.0 },
  { note: "B", freq: 493.88 },
  { note: "C5", freq: 523.25 },
];

const BLACK_KEYS = [
  { note: "C#", freq: 277.18, afterWhite: 0 },
  { note: "D#", freq: 311.13, afterWhite: 1 },
  { note: "F#", freq: 369.99, afterWhite: 3 },
  { note: "G#", freq: 415.3, afterWhite: 4 },
  { note: "A#", freq: 466.16, afterWhite: 5 },
];

export default function ClickablePiano({
  onNote,
}: {
  onNote?: (note: string, freq: number) => void;
}) {
  const [active, setActive] = useState<string | null>(null);

  const press = (note: string, freq: number) => {
    setActive(note);
    if (onNote) onNote(note, freq);
    else void playPianoNote(freq, 0.9);
    window.setTimeout(() => setActive((current) => (current === note ? null : current)), 180);
  };

  return (
    <div className="relative mx-auto w-full max-w-xl select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/motion/piano-keys-still.png"
        alt="Blender-rendered piano keyboard"
        className="block w-full"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
      <div className="absolute inset-x-[11%] bottom-[14%] top-[42%] flex">
        {WHITE_KEYS.map((key) => (
          <button
            key={key.note}
            aria-label={`Play ${key.note}`}
            onClick={() => press(key.note, key.freq)}
            className="relative h-full flex-1"
            style={{
              background: active === key.note ? "rgba(122, 84, 36, 0.18)" : "transparent",
            }}
          />
        ))}
      </div>
      {BLACK_KEYS.map((key) => {
        const left = 11 + ((key.afterWhite + 0.68) / WHITE_KEYS.length) * 78;
        return (
          <button
            key={key.note}
            aria-label={`Play ${key.note}`}
            onClick={() => press(key.note, key.freq)}
            className="absolute top-[42%] h-[28%] w-[6.2%]"
            style={{
              left: `${left}%`,
              background: active === key.note ? "rgba(58, 39, 22, 0.28)" : "transparent",
            }}
          />
        );
      })}
    </div>
  );
}
