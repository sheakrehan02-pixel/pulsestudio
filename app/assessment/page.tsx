"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import AssessmentRunner from "@/components/AssessmentRunner";
import SkillRadar from "@/components/SkillRadar";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import { PHOTOS } from "@/lib/media";
import { getDefaultSkillScores, getRecommendedLabs } from "@/lib/assessment";
import { getPretestQuestions } from "@/lib/questions";
import { savePretestResults } from "@/lib/sessionProgress";
import { LABS } from "@/lib/labs";
import type { SkillScores } from "@/lib/assessment";
import { LabIcon } from "@/components/icons";
import SoundIdentityCard from "@/components/SoundIdentityCard";
import { deriveSoundIdentity, getPersonalizedInsight } from "@/lib/soundIdentity";

export default function AssessmentPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<"intro" | "test" | "results" | "identity" | "recommendations">("intro");
  const [scores, setScores] = useState<SkillScores | null>(null);
  const [questions] = useState(() => getPretestQuestions());

  if (phase === "intro") {
    return (
      <div className="parchment-page relative flex min-h-screen items-center justify-center overflow-hidden p-6 pb-24">
        <PhotoBackdrop src={PHOTOS.mozartLange} dim={0.3} />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="parchment-card relative z-10 max-w-lg space-y-6 p-8 text-center"
        >
          <div className="text-sm uppercase tracking-[0.2em]" style={{ color: "var(--text-muted)" }}>
            Skill Assessment
          </div>
          <h1 className="sheet-title text-4xl md:text-5xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
            A first listen
          </h1>
          <p className="text-lg leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Twelve listening questions, two in each of six areas. The answers are always in the sound,
            so no theory is needed for most of them. You get a rough profile and three labs to start with.
          </p>
          <div className="flex flex-col gap-3">
            <motion.button
              onClick={() => setPhase("test")}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 text-lg font-semibold"
              style={{
                background: "var(--ink)",
                color: "var(--paper)",
              }}
            >
              Start Pretest
            </motion.button>
            <button
              onClick={() => router.push("/labs")}
              className="text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              Skip for now
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            About 5 minutes. No microphone. Headphones help.
          </p>
        </motion.div>
      </div>
    );
  }

  if (phase === "test") {
    return (
      <AssessmentRunner
        questions={questions}
        title="Skill Pretest"
        subtitle="Listen first, then answer. You can replay any clip."
        onComplete={(tested) => {
          const s = { ...getDefaultSkillScores(), ...tested };
          setScores(s);
          savePretestResults(s);
          setPhase("results");
        }}
      />
    );
  }

  if (phase === "results" && scores) {
    return (
      <div className="min-h-screen pb-24" style={{ background: "var(--bg-deep)" }}>
        <div className="px-4 pt-8 pb-4 text-center">
          <h1 className="text-2xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
            Your Skill Profile
          </h1>
        </div>
        <div className="flex justify-center px-4 mb-6">
          <SkillRadar scores={scores} />
        </div>
        <div className="px-4 max-w-md mx-auto">
          <motion.button
            onClick={() => setPhase("identity")}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-4 text-lg font-semibold"
            style={{
              background: "var(--paper)",
              color: "var(--ink)",
            }}
          >
            What this suggests
          </motion.button>
        </div>
      </div>
    );
  }

  if (phase === "identity" && scores) {
    const archetype = deriveSoundIdentity(scores);
    return (
      <div className="min-h-screen p-4 pb-24 flex flex-col items-center justify-center" style={{ background: "var(--bg-deep)" }}>
        <div className="max-w-lg w-full space-y-6">
          <SoundIdentityCard
            archetype={archetype}
            insight={getPersonalizedInsight(scores)}
          />
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            onClick={() => setPhase("recommendations")}
            whileHover={{ scale: 1.03 }}
            className="w-full py-4 text-lg font-semibold text-white"
            style={{
              background: `linear-gradient(135deg, ${archetype.accent}, ${archetype.accent}aa)`,
            }}
          >
            See Your Recommended Labs
          </motion.button>
        </div>
      </div>
    );
  }

  if (phase === "recommendations" && scores) {
    const recommended = getRecommendedLabs(scores, 3);
    return (
      <div className="min-h-screen p-4 pb-24" style={{ background: "var(--bg-deep)" }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-display font-semibold" style={{ color: "var(--text-primary)" }}>
              Labs For You
            </h1>
            <p className="text-sm mt-2" style={{ color: "var(--text-muted)" }}>
              Based on your pretest, focus on these areas first
            </p>
          </div>

          {recommended.map((labId, i) => {
            const lab = LABS.find((l) => l.id === labId);
            if (!lab) return null;
            return (
              <motion.button
                key={labId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => router.push(`/labs/${labId}`)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="paper-card w-full p-5 text-left"
              >
                <div className="flex items-center gap-3">
                  <LabIcon id={lab.icon} size={28} />
                  <div>
                    <div className="font-semibold">{lab.name}</div>
                    <div className="text-sm" style={{ color: "var(--text-muted)" }}>{lab.description}</div>
                  </div>
                </div>
              </motion.button>
            );
          })}

          <motion.button
            onClick={() => router.push("/labs")}
            whileHover={{ scale: 1.02 }}
            className="w-full py-4 font-semibold"
            style={{ background: "var(--paper)", color: "var(--ink)" }}
          >
            Explore All Labs
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return null;
}
