"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LABS } from "@/lib/labs";
import { playClickSound } from "@/lib/audio";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import SiteFooter from "@/components/SiteFooter";
import { LAB_PHOTOS, PHOTOS } from "@/lib/media";
import {
  getSessionData,
  getRecommendedLabsFromSession,
  needsPretest,
  needsWeeklyCheck,
} from "@/lib/sessionProgress";
import { DOMAIN_LABELS, getWeakestDomains } from "@/lib/assessment";
import type { LabId } from "@/lib/labs";

export default function LabsPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(getSessionData());
  const [recommended, setRecommended] = useState<LabId[]>([]);

  useEffect(() => {
    const refresh = () => {
      const data = getSessionData();
      setProgress(data);
      setRecommended(getRecommendedLabsFromSession(3));
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const handleLabClick = (labId: string) => {
    void playClickSound();
    router.push(`/labs/${labId}`);
  };

  const weakDomains = progress.pretestComplete
    ? getWeakestDomains(progress.skillScores, 2)
    : [];

  return (
    <div className="parchment-page relative min-h-screen">
      <PhotoBackdrop src={PHOTOS.pianoHandsScore} dim={0.32} />

      <div className="relative z-10 px-4 pb-28 pt-8 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: "var(--brass)" }}>
                Twelve rooms
              </p>
              <h1 className="sheet-title mt-2 font-display text-5xl md:text-6xl">The labs</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Each room keeps one job: tap, listen, match, or make a small pattern. Photographs sit behind the work so the page feels like a studio, not a dashboard.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                onClick={() => router.push("/progress")}
                className="border px-3 py-2"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                Lv.{progress.level} · {progress.streak} day streak
              </button>
              {needsPretest() && (
                <button
                  onClick={() => router.push("/assessment")}
                  className="px-3 py-2"
                  style={{ background: "var(--paper)", color: "var(--ink)" }}
                >
                  Listening pretest
                </button>
              )}
              {!needsPretest() && (
                <button
                  onClick={() => router.push("/studio")}
                  className="px-3 py-2"
                  style={{ background: "var(--paper)", color: "var(--ink)" }}
                >
                  Studio session
                </button>
              )}
              {needsWeeklyCheck() && !needsPretest() && (
                <button
                  onClick={() => router.push("/weekly-check")}
                  className="border px-3 py-2"
                  style={{ borderColor: "var(--border-warm)", color: "var(--brass)" }}
                >
                  Weekly check
                </button>
              )}
            </div>
          </div>

          {recommended.length > 0 && (
            <div className="mb-8">
              <p className="mb-3 text-sm" style={{ color: "var(--text-muted)" }}>
                Suggested next
                {weakDomains.length > 0 && (
                  <span> · weaker areas: {weakDomains.map((d) => DOMAIN_LABELS[d].split(" ")[0]).join(", ")}</span>
                )}
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {recommended.map((labId) => {
                  const lab = LABS.find((l) => l.id === labId);
                  if (!lab) return null;
                  return (
                    <button
                      key={labId}
                      onClick={() => handleLabClick(labId)}
                      className="parchment-card overflow-hidden text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={LAB_PHOTOS[labId]} alt="" className="h-28 w-full object-cover" />
                      <div className="p-4">
                        <div className="font-display text-xl">{lab.name}</div>
                        <div className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>{lab.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {LABS.map((lab, index) => (
              <button
                key={lab.id}
                onClick={() => handleLabClick(lab.id)}
                className={`parchment-card overflow-hidden text-left ${index === 0 ? "md:col-span-2 lg:col-span-1" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={LAB_PHOTOS[lab.id]}
                  alt=""
                  className="h-40 w-full object-cover object-center"
                  style={{ filter: "saturate(0.9)" }}
                />
                <div className="p-5">
                  <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--brass)" }}>
                    {lab.category}
                  </p>
                  <h2 className="mt-1 font-display text-2xl">{lab.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {lab.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <SiteFooter compact />
      </div>
    </div>
  );
}
