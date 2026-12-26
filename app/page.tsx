"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { playClickSound, stopAllAudio } from "@/lib/audio";
import { needsPretest, needsWeeklyCheck, getSessionData } from "@/lib/sessionProgress";
import { SOUND_ARCHETYPES } from "@/lib/soundIdentity";
import { PHOTOS } from "@/lib/media";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import ClickablePiano from "@/components/ClickablePiano";
import { APP_NAME } from "@/lib/brand";
import SiteFooter from "@/components/SiteFooter";

export default function LandingPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [showPretestBanner, setShowPretestBanner] = useState(false);
  const [showWeeklyBanner, setShowWeeklyBanner] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShowPretestBanner(needsPretest());
    setShowWeeklyBanner(needsWeeklyCheck());
  }, []);

  const go = (path: string) => {
    stopAllAudio();
    void playClickSound();
    router.push(path);
  };

  const handleStart = () => {
    go(needsPretest() ? "/assessment" : "/studio");
  };

  const data = mounted ? getSessionData() : null;
  const identity = data?.soundIdentity ? SOUND_ARCHETYPES[data.soundIdentity] : null;

  return (
    <div className="parchment-page relative min-h-screen overflow-hidden">
      <PhotoBackdrop src={PHOTOS.pianoStage} dim={0.38} />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 pb-8 pt-8 md:px-10 md:pt-12">
        <header className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: "var(--brass)" }}>
              A paper practice book
            </p>
            <h1 className="sheet-title mt-2 font-display text-[2.7rem] leading-none sm:text-5xl md:text-7xl">{APP_NAME}</h1>
          </div>
          <button
            onClick={() => go("/credits")}
            className="hidden text-xs uppercase tracking-[0.18em] md:block"
            style={{ color: "var(--text-muted)" }}
          >
            Credits
          </button>
        </header>

        {mounted && showPretestBanner && (
          <p className="mb-6 max-w-xl text-sm" style={{ color: "var(--text-secondary)" }}>
            First visit: take the short listening pretest so the rooms can meet you where you are.
          </p>
        )}

        {mounted && showWeeklyBanner && !showPretestBanner && (
          <button
            onClick={() => go("/weekly-check")}
            className="mb-6 max-w-xl text-left text-sm underline underline-offset-4"
            style={{ color: "var(--brass)" }}
          >
            Weekly check is ready. See what changed since last time.
          </button>
        )}

        <div className="grid flex-1 items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="parchment-card p-6 md:p-8">
            <p className="max-w-xl font-display text-2xl italic leading-snug md:text-3xl">
              {identity
                ? `You came back as ${identity.title}. The page is still open.`
                : "Twelve rooms for rhythm, pitch, harmony, and the plain work of listening."}
            </p>
            <p className="mt-5 max-w-lg text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Steinway samples from the University of Iowa. Drum hits, woodblock, and clave from public recordings.
              Mozart, a concert-hall piano, real keyboard photographs, and a Maelzel metronome — credited, not generated.
            </p>

            {data && data.pretestComplete && (
              <p className="mt-5 text-sm" style={{ color: "var(--text-muted)" }}>
                Level {data.level} · {data.streak}-day streak · {data.seasonXP} season marks
              </p>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={handleStart}
                className="px-7 py-3 text-sm font-semibold tracking-wide"
                style={{ background: "var(--ink)", color: "var(--paper)" }}
              >
                {showPretestBanner ? "Take the listening pretest" : "Open today’s studio"}
              </button>
              <button
                onClick={() => go("/labs")}
                className="border px-7 py-3 text-sm font-semibold tracking-wide"
                style={{ borderColor: "var(--border-warm)", color: "var(--ink)" }}
              >
                Walk through the labs
              </button>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="parchment-card overflow-hidden p-3">
              <ClickablePiano />
              <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
                Paper-cut keys made from a real piano photograph. Press one to hear the Steinway sample.
              </p>
            </div>
            <figure className="paper-cut p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PHOTOS.pianoKeyboardFront}
                alt="Close-up photograph of real piano keys"
                className="photo-cut photo-wash w-full"
              />
              <figcaption className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
                Raysonho, close-up of a piano keyboard
              </figcaption>
            </figure>

            <div className="grid grid-cols-3 gap-3">
              <figure className="parchment-card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.mozartKrafft} alt="Barbara Krafft’s 1819 portrait of Wolfgang Amadeus Mozart" className="photo-wash aspect-[4/5] w-full object-cover object-top" />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Mozart, Krafft, 1819
                </figcaption>
              </figure>
              <figure className="parchment-card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.mozartLange} alt="Joseph Lange’s unfinished portrait of Mozart" className="photo-wash aspect-[4/5] w-full object-cover" />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Lange, unfinished, 1782
                </figcaption>
              </figure>
              <figure className="parchment-card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.metronome} alt="Maelzel metronome, about 1821, Metropolitan Museum of Art" className="photo-wash aspect-[4/5] w-full object-cover" />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Maelzel metronome, MET
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        <SiteFooter />
      </div>
    </div>
  );
}
