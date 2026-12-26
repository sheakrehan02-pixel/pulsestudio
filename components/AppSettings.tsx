"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clearProgress } from "@/lib/sessionProgress";
import { feelBeat, isNative, reminderTime, setFeelBeat, setReminder } from "@/lib/native";

export default function AppSettings({ onCleared }: { onCleared: () => void }) {
  const [native, setNative] = useState(false);
  const [feel, setFeel] = useState(true);
  const [time, setTime] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setNative(isNative());
    setFeel(feelBeat());
    setTime(reminderTime());
  }, []);

  const change = async (next: string | null) => {
    setNote("");
    try {
      if (await setReminder(next)) setTime(next);
      else setNote("Notifications are off for this app. You can turn them on in the iPhone's Settings.");
    } catch {
      setNote("That didn't save. Try again.");
    }
  };

  return (
    <section className="mt-10" aria-labelledby="settings-title">
      <h2 id="settings-title" className="font-display text-2xl">Settings</h2>
      <div className="parchment-card mt-3 space-y-5 p-5">
        {native && (
          <>
            <label className="flex min-h-[44px] items-center justify-between gap-4">
              <span>
                <span className="block font-medium">Feel the beat</span>
                <span className="block text-sm" style={{ color: "var(--text-muted)" }}>The phone taps your hand on every click.</span>
              </span>
              <input
                type="checkbox"
                className="h-6 w-6 shrink-0"
                checked={feel}
                onChange={(e) => {
                  setFeel(e.target.checked);
                  setFeelBeat(e.target.checked);
                }}
              />
            </label>
            <div className="flex min-h-[44px] items-center justify-between gap-4">
              <label className="flex flex-1 items-center justify-between gap-4">
                <span>
                  <span className="block font-medium">Daily reminder</span>
                  <span className="block text-sm" style={{ color: "var(--text-muted)" }}>One notification a day, at the time you choose.</span>
                </span>
                <input
                  type="checkbox"
                  className="h-6 w-6 shrink-0"
                  checked={time !== null}
                  onChange={(e) => void change(e.target.checked ? "17:00" : null)}
                />
              </label>
            </div>
            {time !== null && (
              <label className="flex min-h-[44px] items-center justify-between gap-4">
                <span className="font-medium">Remind me at</span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => e.target.value && void change(e.target.value)}
                  className="border bg-transparent px-3 py-2"
                  style={{ borderColor: "var(--border-warm)" }}
                />
              </label>
            )}
          </>
        )}
        {asking ? (
          <div>
            <p>Erase every score, streak and visit? This can&rsquo;t be undone.</p>
            <div className="mt-3 flex gap-3">
              <button
                onClick={() => {
                  clearProgress();
                  setAsking(false);
                  setNote("Your progress was erased.");
                  onCleared();
                }}
                className="min-h-[44px] px-5 font-semibold"
                style={{ background: "var(--ink)", color: "var(--paper)" }}
              >
                Erase progress
              </button>
              <button
                onClick={() => setAsking(false)}
                className="min-h-[44px] border px-5 font-semibold"
                style={{ borderColor: "var(--border-warm)" }}
              >
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAsking(true)} className="min-h-[44px] text-left font-medium underline underline-offset-4">
            Erase my progress
          </button>
        )}
        {note && <p role="status" className="text-sm">{note}</p>}
        <p className="text-sm">
          <Link href="/privacy" className="inline-block py-2 pr-6 underline underline-offset-4">Privacy</Link>
          <Link href="/support" className="inline-block py-2 underline underline-offset-4">Help and contact</Link>
        </p>
      </div>
    </section>
  );
}
