"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { playClickSound } from "@/lib/audio";
import { needsPretest, needsWeeklyCheck, getSessionData } from "@/lib/sessionProgress";
import { SOUND_ARCHETYPES } from "@/lib/soundIdentity";
import { PHOTOS } from "@/lib/media";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import BlenderLoop from "@/components/BlenderLoop";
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

  const handleStart = () => {
    void playClickSound();
    if (needsPretest()) {
      router.push("/assessment");
    } else {
      router.push("/studio");
    }
  };

  const data = mounted ? getSessionData() : null;
  const identity = data?.soundIdentity ? SOUND_ARCHETYPES[data.soundIdentity] : null;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <PhotoBackdrop src={PHOTOS.pianoStage} dim={0.8} />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 pb-8 pt-8 md:px-10 md:pt-12">
        <header className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: "var(--brass)" }}>
              A practice room in the browser
            </p>
            <h1 className="mt-2 font-display text-5xl leading-none md:text-7xl">Music Lab</h1>
          </div>
          <button
            onClick={() => router.push("/credits")}
            className="hidden text-xs uppercase tracking-[0.18em] md:block"
            style={{ color: "var(--text-muted)" }}
          >
            Credits
          </button>
        </header>

        {mounted && showPretestBanner && (
          <p className="mb-6 max-w-xl text-sm" style={{ color: "var(--text-secondary)" }}>
            First visit: take the short listening pretest so the labs can meet you where you are.
          </p>
        )}

        {mounted && showWeeklyBanner && !showPretestBanner && (
          <button
            onClick={() => router.push("/weekly-check")}
            className="mb-6 max-w-xl text-left text-sm underline underline-offset-4"
            style={{ color: "var(--brass)" }}
          >
            Weekly check is ready. See what changed since last time.
          </button>
        )}

        <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="max-w-xl font-display text-2xl italic leading-snug md:text-3xl" style={{ color: "var(--paper)" }}>
              {identity
                ? `You came back as ${identity.title}. The bench is still warm.`
                : "Twelve rooms for rhythm, pitch, harmony, and the plain work of listening."}
            </p>
            <p className="mt-5 max-w-lg text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Real piano samples from a Steinway B. Drum hits, woodblock, and clave from public recordings.
              Photographs of Mozart, Maelzel’s metronome, and a concert-hall Steinway — credited, not generated.
            </p>

            {data && data.pretestComplete && (
              <p className="mt-5 text-sm" style={{ color: "var(--text-muted)" }}>
                Level {data.level} · {data.streak}-day streak · {data.seasonXP} season XP
              </p>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={handleStart}
                className="px-7 py-3 text-sm font-semibold tracking-wide"
                style={{ background: "var(--paper)", color: "var(--ink)" }}
              >
                {showPretestBanner ? "Take the listening pretest" : "Open today’s studio"}
              </button>
              <button
                onClick={() => {
                  void playClickSound();
                  router.push("/labs");
                }}
                className="border px-7 py-3 text-sm font-semibold tracking-wide"
                style={{ borderColor: "var(--border-warm)", color: "var(--paper)" }}
              >
                Walk through the labs
              </button>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="paper-card overflow-hidden">
              <BlenderLoop
                src="/motion/piano-loop.mp4"
                poster={PHOTOS.cristofori}
                label="Blender animation of a wooden grand piano with moving keys"
                className="aspect-[16/10]"
              />
              <p className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
                Modeled and rendered in Blender for this site. Keys press through a short phrase.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <figure className="paper-card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.mozartKrafft} alt="Barbara Krafft’s 1819 portrait of Wolfgang Amadeus Mozart" className="aspect-[4/5] w-full object-cover object-top" />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Mozart, Krafft, 1819
                </figcaption>
              </figure>
              <figure className="paper-card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTOS.mozartLange} alt="Joseph Lange’s unfinished portrait of Mozart" className="aspect-[4/5] w-full object-cover" />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Lange, unfinished, 1782
                </figcaption>
              </figure>
              <figure className="paper-card overflow-hidden">
                <BlenderLoop
                  src="/motion/metro-loop.mp4"
                  poster={PHOTOS.metronome}
                  label="Blender animation of a wooden metronome with a swinging pendulum"
                  className="aspect-[4/5]"
                />
                <figcaption className="px-2 py-2 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Blender metronome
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
