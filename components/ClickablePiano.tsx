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
    <div className="paper-cut relative mx-auto w-full max-w-xl select-none px-3 pb-4 pt-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/textures/tape-strip.png" alt="" className="tape tape-tl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/textures/tape-strip.png" alt="" className="tape tape-tr" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/textures/tape-strip.png" alt="" className="tape tape-bl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/textures/tape-strip.png" alt="" className="tape tape-br" />

      <div className="relative mx-auto flex h-52 w-full max-w-lg items-end justify-center gap-[3px] px-2">
        {WHITE_KEYS.map((key, index) => (
          <button
            key={key.note}
            aria-label={`Play ${key.note}`}
            onClick={() => press(key.note, key.freq)}
            className="paper-key paper-key-white relative h-full flex-1"
            style={{
              transform: active === key.note ? "translateY(6px) rotate(-0.4deg)" : `rotate(${index % 2 === 0 ? -0.4 : 0.5}deg)`,
              backgroundImage: 'url("/textures/key-ivory.jpg")',
            }}
          >
            <span className="absolute bottom-2 left-0 right-0 text-center text-[10px] font-semibold" style={{ color: "#5c432c" }}>
              {key.note}
            </span>
          </button>
        ))}
        {BLACK_KEYS.map((key) => {
          const left = ((key.afterWhite + 0.72) / WHITE_KEYS.length) * 100 - 3.2;
          return (
            <button
              key={key.note}
              aria-label={`Play ${key.note}`}
              onClick={() => press(key.note, key.freq)}
              className="paper-key paper-key-black absolute top-0 h-[52%] w-[6.4%]"
              style={{
                left: `${left}%`,
                transform: active === key.note ? "translateY(5px)" : "rotate(0.6deg)",
                backgroundImage: 'url("/textures/key-ebony.jpg")',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
