import type { SkillScores, SkillDomain } from "./assessment";
import { DOMAIN_LABELS, getWeakestDomains } from "./assessment";
import type { LabId } from "./labs";

export type SoundArchetypeId =
  | "pulse-keeper"
  | "ear-alchemist"
  | "tone-sculptor"
  | "pattern-architect"
  | "harmony-seeker"
  | "free-composer"
  | "complete-musician";

export interface SoundArchetype {
  id: SoundArchetypeId;
  title: string;
  tagline: string;
  description: string;
  edge: string;
  growthEdge: string;
  gradient: string;
  accent: string;
  domains: SkillDomain[];
  signatureLabs: LabId[];
}

export const SOUND_ARCHETYPES: Record<SoundArchetypeId, SoundArchetype> = {
  "pulse-keeper": {
    id: "pulse-keeper",
    title: "The Pulse Keeper",
    tagline: "Timing came out strongest",
    description:
      "You kept a steady pulse and heard small changes in tempo. That is the base everything else in music sits on.",
    edge: "Pulse and tempo",
    growthEdge: "Try pitch and harmony next",
    gradient: "from-[#4a8578] via-[#5a9a8e] to-[#6ab09a]",
    accent: "#3f6f66",
    domains: ["rhythm", "structure"],
    signatureLabs: ["rhythm", "groove", "tempo"],
  },
  "ear-alchemist": {
    id: "ear-alchemist",
    title: "The Ear Alchemist",
    tagline: "Pitch came out strongest",
    description:
      "You could tell which note was higher and how far apart two notes were. Singing back what you hear will build on it.",
    edge: "Pitch and intervals",
    growthEdge: "Try rhythm and patterns next",
    gradient: "from-[#c27458] via-[#d4856a] to-[#e69a80]",
    accent: "#8f4129",
    domains: ["pitch", "harmony"],
    signatureLabs: ["pitch", "intervals", "scales"],
  },
  "tone-sculptor": {
    id: "tone-sculptor",
    title: "The Tone Sculptor",
    tagline: "Tone came out strongest",
    description:
      "You could pick out instruments and small differences in loudness. Listen for how a note starts, not only what note it is.",
    edge: "Instruments and loudness",
    growthEdge: "Try patterns and rhythm next",
    gradient: "from-[#d4a43a] via-[#e8b84a] to-[#f0c860]",
    accent: "#7d530e",
    domains: ["sound", "creativity"],
    signatureLabs: ["sound-design", "dynamics", "creativity"],
  },
  "pattern-architect": {
    id: "pattern-architect",
    title: "The Pattern Architect",
    tagline: "Patterns came out strongest",
    description:
      "You heard where the drums fell and noticed when one hit changed. That is most of what building a beat takes.",
    edge: "Beats and patterns",
    growthEdge: "Try pitch and harmony next",
    gradient: "from-[#4a8578] via-[#5a9a8e] to-[#d4856a]",
    accent: "#3f6f66",
    domains: ["structure", "rhythm"],
    signatureLabs: ["pattern", "groove", "rhythm"],
  },
  "harmony-seeker": {
    id: "harmony-seeker",
    title: "The Harmony Seeker",
    tagline: "Harmony came out strongest",
    description:
      "You could hear major from minor and tell when a phrase had come home. Try naming the chords in a song you know.",
    edge: "Chords and endings",
    growthEdge: "Try rhythm and sound next",
    gradient: "from-[#d4856a] via-[#c9a0dc] to-[#e69a80]",
    accent: "#7d3a5c",
    domains: ["harmony", "pitch"],
    signatureLabs: ["harmony", "scales", "intervals"],
  },
  "free-composer": {
    id: "free-composer",
    title: "The Free Composer",
    tagline: "Musical memory came out strongest",
    description:
      "You held a melody in your head and played it back. Use that: hum an idea, then find it on the keys.",
    edge: "Remembering melodies",
    growthEdge: "Try intervals and rhythm next",
    gradient: "from-[#e8b84a] via-[#d4856a] to-[#5a9a8e]",
    accent: "#7d530e",
    domains: ["creativity", "sound"],
    signatureLabs: ["creativity", "memory", "sound-design"],
  },
  "complete-musician": {
    id: "complete-musician",
    title: "The Complete Musician",
    tagline: "No area stood out",
    description:
      "Your areas came out close together. With only two questions each, that is common, so follow what you enjoy.",
    edge: "An even spread",
    growthEdge: "Pick any lab you have not opened",
    gradient: "from-[#5a9a8e] via-[#e8b84a] to-[#d4856a]",
    accent: "#3f6f66",
    domains: ["rhythm", "pitch", "harmony"],
    signatureLabs: ["rhythm", "pitch", "harmony"],
  },
};

function getStrongestDomains(scores: SkillScores, count = 2): SkillDomain[] {
  return (Object.entries(scores) as [SkillDomain, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([d]) => d);
}

function isBalanced(scores: SkillScores): boolean {
  const values = Object.values(scores);
  const max = Math.max(...values);
  const min = Math.min(...values);
  return max - min <= 15;
}

export function deriveSoundIdentity(scores: SkillScores): SoundArchetype {
  if (isBalanced(scores)) return SOUND_ARCHETYPES["complete-musician"];

  const [top, second] = getStrongestDomains(scores, 2);
  const pair = new Set([top, second]);

  if (pair.has("rhythm") && pair.has("structure")) return SOUND_ARCHETYPES["pattern-architect"];
  if (pair.has("pitch") && pair.has("harmony")) return SOUND_ARCHETYPES["harmony-seeker"];
  // Otherwise the single strongest area decides, so every profile can be reached.
  const byTop: Record<SkillDomain, SoundArchetypeId> = {
    rhythm: "pulse-keeper",
    pitch: "ear-alchemist",
    sound: "tone-sculptor",
    structure: "pattern-architect",
    harmony: "harmony-seeker",
    creativity: "free-composer",
  };
  return SOUND_ARCHETYPES[byTop[top!]];
}

export interface MicroLesson {
  id: string;
  domain: SkillDomain;
  title: string;
  insight: string;
  practice: string;
}

export const MICRO_LESSONS: MicroLesson[] = [
  {
    id: "ml-rhythm-1",
    domain: "rhythm",
    title: "The Pocket",
    insight: "Players talk about 'the pocket': staying in one steady place against the beat. Many grooves sit a hair behind it.",
    practice: "Tap along with a metronome at 80 BPM. Try landing just after the click.",
  },
  {
    id: "ml-pitch-1",
    domain: "pitch",
    title: "Relative Pitch",
    insight: "You don't need perfect pitch. Relative pitch — hearing intervals — is learnable by anyone.",
    practice: "Hum a note, then hum a perfect 5th above it. That's your first interval.",
  },
  {
    id: "ml-sound-1",
    domain: "sound",
    title: "Timbre Is Identity",
    insight: "The same note on a flute and a violin has the same pitch. The mix of overtones is what changes.",
    practice: "Play one note on flute, violin and marimba. Describe how each one starts.",
  },
  {
    id: "ml-structure-1",
    domain: "structure",
    title: "Repetition Creates Groove",
    insight: "A beat is held together by what repeats. Leaving gaps makes the hits you keep easier to feel.",
    practice: "Put the kick on beats 1 and 3 and the snare on 2 and 4. Then add one hi-hat pattern.",
  },
  {
    id: "ml-harmony-1",
    domain: "harmony",
    title: "Major vs Minor",
    insight: "Major and minor differ by one semitone in the middle note. Many listeners hear major as brighter.",
    practice: "Play C major, then C minor. Listen only to the middle note.",
  },
  {
    id: "ml-creativity-1",
    domain: "creativity",
    title: "Constraints Unlock Creativity",
    insight: "A small set of notes makes choices easier, so you finish more ideas.",
    practice: "Write a melody using only C, E, and G. No other notes allowed.",
  },
];

export function getMicroLessonForDomain(domain: SkillDomain): MicroLesson {
  const pool = MICRO_LESSONS.filter((l) => l.domain === domain);
  return pool[Math.floor(Math.random() * pool.length)] ?? MICRO_LESSONS[0]!;
}

export function getPersonalizedInsight(scores: SkillScores): string {
  const weak = getWeakestDomains(scores, 1)[0];
  const strong = getStrongestDomains(scores, 1)[0];
  if (!weak || !strong) return "Practise a little and check again next week.";
  return `Strongest so far: ${DOMAIN_LABELS[strong].toLowerCase()}. Most room to grow: ${DOMAIN_LABELS[weak].toLowerCase()}.`;
}
