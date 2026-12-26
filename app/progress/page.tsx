"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getSessionData,
  getSuggestedLab,
  getWeeklyProgress,
  getLabStats,
  getRecommendedLabsFromSession,
  needsPretest,
  needsWeeklyCheck,
} from "@/lib/sessionProgress";
import { LABS } from "@/lib/labs";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import AppSettings from "@/components/AppSettings";
import SiteFooter from "@/components/SiteFooter";
import { PHOTOS } from "@/lib/media";
import { DOMAIN_LABELS, getWeakestDomains } from "@/lib/assessment";
import { SOUND_ARCHETYPES } from "@/lib/soundIdentity";
import type { LabId } from "@/lib/labs";

export default function ProgressPage() {
  const router = useRouter();
  const [data, setData] = useState(getSessionData());
  const [suggestedLab, setSuggestedLab] = useState<LabId | null>(null);
  const [recommended, setRecommended] = useState<LabId[]>([]);
  const [weekly, setWeekly] = useState(getWeeklyProgress());

  useEffect(() => {
    const refresh = () => {
      setData(getSessionData());
      setSuggestedLab(getSuggestedLab());
      setRecommended(getRecommendedLabsFromSession(3));
      setWeekly(getWeeklyProgress());
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${hrs} h ${m} min` : `${hrs} h`;
  };

  const identity = data.soundIdentity ? SOUND_ARCHETYPES[data.soundIdentity] : null;
  const suggested = suggestedLab ? LABS.find((l) => l.id === suggestedLab) : null;

  return (
    <div className="parchment-page relative min-h-screen">
      <PhotoBackdrop src={PHOTOS.mozartAutograph} dim={0.35} />

      <div className="relative z-10 mx-auto max-w-3xl px-5 pb-8 pt-10">
        <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: "var(--brass)" }}>
          Practice ledger
        </p>
        <h1 className="sheet-title mt-2 font-display text-5xl">Stats</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          A plain record of the hours, the rooms you opened, and what the ear still needs.
        </p>

        <div className="ink-rule my-8" />

        <section className="parchment-card p-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>Level</div>
              <div className="mt-1 font-display text-4xl">{data.level}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>Marks</div>
              <div className="mt-1 font-display text-4xl">{data.totalXP}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>Days</div>
              <div className="mt-1 font-display text-4xl">{data.streak}</div>
            </div>
          </div>
          <p className="mt-5 text-sm" style={{ color: "var(--text-secondary)" }}>
            {data.totalXP % 100} of 100 marks toward the next level. This week: {weekly.minutes} of {weekly.goal} minutes.
          </p>
        </section>

        {identity && (
          <section className="parchment-card mt-5 p-6">
            <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--brass)" }}>Sound identity</p>
            <h2 className="mt-1 font-display text-3xl">{identity.title}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {identity.tagline}
            </p>
          </section>
        )}

        {data.pretestComplete && (
          <section className="parchment-card mt-5 p-6">
            <h2 className="font-display text-3xl">Ear and hand</h2>
            <div className="mt-4 space-y-3">
              {(Object.keys(data.skillScores) as (keyof typeof data.skillScores)[]).map((domain) => (
                <div key={domain}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{DOMAIN_LABELS[domain]}</span>
                    <span>{data.skillScores[domain]}</span>
                  </div>
                  <div className="h-1.5" style={{ background: "rgba(90, 58, 28, 0.15)" }}>
                    <div
                      className="h-full"
                      style={{ width: `${data.skillScores[domain]}%`, background: "var(--brass)" }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {getWeakestDomains(data.skillScores, 2).length > 0 && (
              <p className="mt-4 text-sm" style={{ color: "var(--text-muted)" }}>
                Still thin: {getWeakestDomains(data.skillScores, 2).map((d) => DOMAIN_LABELS[d]).join(" · ")}
              </p>
            )}
          </section>
        )}

        {(needsPretest() || needsWeeklyCheck()) && (
          <button
            onClick={() => router.push(needsPretest() ? "/assessment" : "/weekly-check")}
            className="parchment-card mt-5 w-full p-5 text-left"
          >
            <div className="font-display text-2xl">
              {needsPretest() ? "Take the listening pretest" : "Weekly check is ready"}
            </div>
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
              {needsPretest()
                ? "Twelve short questions. The ledger stays empty until this is done."
                : "Hear the same kinds of questions again and see what changed."}
            </p>
          </button>
        )}

        {suggested && (
          <button
            onClick={() => router.push(`/labs/${suggested.id}`)}
            className="parchment-card mt-5 w-full p-5 text-left"
          >
            <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--brass)" }}>Next room</p>
            <div className="mt-1 font-display text-2xl">{suggested.name}</div>
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>{suggested.description}</p>
          </button>
        )}

        {recommended.length > 0 && (
          <section className="mt-6">
            <h2 className="font-display text-2xl">Rooms worth another visit</h2>
            <div className="mt-3 space-y-2">
              {recommended.map((labId) => {
                const lab = LABS.find((l) => l.id === labId);
                if (!lab) return null;
                return (
                  <button
                    key={labId}
                    onClick={() => router.push(`/labs/${labId}`)}
                    className="parchment-card w-full p-4 text-left"
                  >
                    <div className="font-medium">{lab.name}</div>
                    <div className="text-sm" style={{ color: "var(--text-muted)" }}>{lab.description}</div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="font-display text-2xl">Hours in each room</h2>
          <div className="mt-3 space-y-2">
            {LABS.map((lab) => {
              const stats = getLabStats(lab.id);
              return (
                <button
                  key={lab.id}
                  onClick={() => router.push(`/labs/${lab.id}`)}
                  className="parchment-card flex w-full items-baseline justify-between gap-4 p-4 text-left"
                >
                  <div>
                    <div className="font-medium">{lab.name}</div>
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {(stats?.totalSessions ?? 0) === 1 ? "1 visit" : `${stats?.totalSessions ?? 0} visits`} · {formatTime(stats?.totalTimeMs ?? 0)}
                    </div>
                  </div>
                  <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    {stats?.totalXP ?? 0} marks
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <AppSettings
          onCleared={() => {
            setData(getSessionData());
            setSuggestedLab(getSuggestedLab());
            setRecommended(getRecommendedLabsFromSession(3));
            setWeekly(getWeeklyProgress());
          }}
        />

        <SiteFooter compact />
      </div>
    </div>
  );
}
