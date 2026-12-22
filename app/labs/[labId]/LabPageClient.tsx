"use client";

import { useRouter } from "next/navigation";
import { LABS } from "@/lib/labs";
import { LabSessionProvider } from "@/components/LabSessionContext";
import RhythmLab from "@/components/labs/RhythmLab";
import PitchLab from "@/components/labs/PitchLab";
import SoundDesignLab from "@/components/labs/SoundDesignLab";
import PatternLab from "@/components/labs/PatternLab";
import HarmonyLab from "@/components/labs/HarmonyLab";
import CreativityLab from "@/components/labs/CreativityLab";
import TempoLab from "@/components/labs/TempoLab";
import IntervalLab from "@/components/labs/IntervalLab";
import DynamicsLab from "@/components/labs/DynamicsLab";
import MemoryLab from "@/components/labs/MemoryLab";
import ScalesLab from "@/components/labs/ScalesLab";
import GrooveLab from "@/components/labs/GrooveLab";
import LabTip from "@/components/LabTip";
import PhotoBackdrop from "@/components/PhotoBackdrop";
import { LAB_PHOTOS } from "@/lib/media";
import type { LabId } from "@/lib/labs";

const LAB_TIPS: Record<string, { title: string; tips: string[] }> = {
  rhythm: {
    title: "Rhythm Lab Tips",
    tips: [
      "Tap the pad or press Space with the beat",
      "Start the metronome first, then tap when you hear the woodblock",
      "Slower tempos, around 60–80, make the pocket easier to hear",
    ],
  },
  pitch: {
    title: "Pitch Lab Tips",
    tips: [
      "Click keys or use A S D F G H J K L for white keys",
      "These are Steinway samples, not synthesized tones",
      "Try a simple melody and listen for the space between notes",
    ],
  },
  "sound-design": {
    title: "Sound Design Tips",
    tips: [
      "The moving line is the real sound, not a drawing of it",
      "440 Hz is concert A — try doubling or halving it",
      "Play one note on flute, then violin, and compare the shapes",
    ],
  },
  pattern: {
    title: "Pattern Lab Tips",
    tips: [
      "Rows are drums, columns are sixteenth notes",
      "Put the kick on beat 1 and the snare on 2 and 4 first",
      "Change one square while it plays and listen for the difference",
    ],
  },
  harmony: {
    title: "Harmony Lab Tips",
    tips: [
      "Each chord has a different weight",
      "C major and G major often sit well together",
      "Play a short progression and listen for the return home",
    ],
  },
  creativity: {
    title: "Creativity Sandbox Tips",
    tips: [
      "No score, no fail state",
      "Use the keyboard for faster playing",
      "Every instrument here is a recording",
    ],
  },
  tempo: {
    title: "Tempo Lab Tips",
    tips: [
      "Listen to the woodblock first, then tap",
      "Start slow and work up",
      "Compare two tempos side by side",
    ],
  },
  intervals: {
    title: "Interval Lab Tips",
    tips: [
      "The distance between two notes is the interval",
      "Major 3rd is brighter; minor 3rd is darker",
      "A perfect 5th is the open, hollow one",
    ],
  },
  dynamics: {
    title: "Dynamics Lab Tips",
    tips: [
      "pp is very soft, ff is very loud",
      "Crescendo means growing louder",
      "In the quiz, compare the second note with the first, which is always mf",
    ],
  },
  memory: {
    title: "Memory Lab Tips",
    tips: [
      "Hear the whole sequence before you tap",
      "Start short",
      "Hum it once before you answer. Seven notes is a lot for anyone",
    ],
  },
  scales: {
    title: "Scales Lab Tips",
    tips: [
      "Major is brighter; minor is darker",
      "Pentatonic uses five notes",
      "All four start on C, so listen to the pattern and not the first note",
    ],
  },
  groove: {
    title: "Groove Lab Tips",
    tips: [
      "Straight grooves keep even time",
      "Swing leans long-short",
      "Syncopation puts weight off the main beat",
    ],
  },
};

export default function LabPageClient({ labId }: { labId: string }) {
  const router = useRouter();
  const lab = LABS.find((l) => l.id === labId);

  if (!lab) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Lab not found</p>
      </div>
    );
  }

  const LabComponent = {
    rhythm: RhythmLab,
    pitch: PitchLab,
    "sound-design": SoundDesignLab,
    pattern: PatternLab,
    harmony: HarmonyLab,
    creativity: CreativityLab,
    tempo: TempoLab,
    intervals: IntervalLab,
    dynamics: DynamicsLab,
    memory: MemoryLab,
    scales: ScalesLab,
    groove: GrooveLab,
  }[labId];

  if (!LabComponent) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Lab coming soon</p>
      </div>
    );
  }

  const tips = LAB_TIPS[labId];
  const photo = LAB_PHOTOS[lab.id];

  return (
    <LabSessionProvider labId={labId as LabId}>
      <div className="parchment-page relative min-h-screen">
        <PhotoBackdrop src={photo} dim={0.28} />
        <button
          onClick={() => router.push("/labs")}
          className="absolute left-4 top-4 z-50 border px-4 py-2 text-sm"
          style={{
            background: "rgba(243, 230, 200, 0.88)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink)",
          }}
        >
          Back to labs
        </button>

        <div className="relative z-10">
          <LabComponent lab={lab} />
        </div>

        {/* In the corner on wide screens. On phones it follows the lab, where it cannot cover the title. */}
        {tips && (
          <div className="relative z-20 mx-auto -mt-16 max-w-lg px-4 pb-28 xl:absolute xl:right-4 xl:top-4 xl:mt-0 xl:w-72 xl:px-0 xl:pb-0">
            <LabTip title={tips.title} tips={tips.tips} defaultOpen={false} />
          </div>
        )}
      </div>
    </LabSessionProvider>
  );
}
