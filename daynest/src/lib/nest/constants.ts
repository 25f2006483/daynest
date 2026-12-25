import { Cloud, CloudRain, CloudSun, Flower2, Sun, type LucideIcon } from "lucide-react";

export const TONES = {
  blush: "bg-tone-blush",
  sage: "bg-tone-sage",
  butter: "bg-tone-butter",
  lilac: "bg-tone-lilac",
  sky: "bg-tone-sky",
} as const;
export type Tone = keyof typeof TONES;
export const TONE_NAMES = Object.keys(TONES) as Tone[];
export const toneClass = (tone: string): string => TONES[tone as Tone] ?? TONES.blush;

export const MOODS: { value: number; label: string; icon: LucideIcon }[] = [
  { value: 1, label: "Heavy", icon: CloudRain },
  { value: 2, label: "Low", icon: Cloud },
  { value: 3, label: "Okay", icon: CloudSun },
  { value: 4, label: "Good", icon: Sun },
  { value: 5, label: "Radiant", icon: Flower2 },
];
export const moodOf = (value: number | null) => MOODS.find((mood) => mood.value === value);

export const GOAL_AREAS = ["personal", "studies", "wellness", "career", "creative", "home"];
export const HORIZONS = [
  { value: "short", label: "Short-term" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
] as const;
export const TIMES_OF_DAY = ["morning", "afternoon", "evening"] as const;
export const SELF_CARE = ["Skincare", "Meditation", "Reading", "Personal care"];
export const EXERCISES = ["Walk", "Run", "Yoga", "Strength", "Cycling", "Swimming", "Dance"];

export const AFFIRMATIONS = [
  "Make today a little more yours.",
  "Small steps still move you forward.",
  "You are allowed to grow slowly.",
  "Rest is part of the plan.",
  "Begin where you are, with what you have.",
  "Be as gentle with yourself as you are with others.",
  "One page at a time.",
  "What you tend to will bloom.",
  "Today does not need to be perfect to be good.",
  "Your pace is a fine pace.",
];

export const PROMPTS = [
  "What made you smile today?",
  "What felt heavy, and what would lighten it?",
  "Who were you grateful for today?",
  "What did you learn about yourself?",
  "Which moment would you like to keep?",
  "What does tomorrow-you need from today-you?",
  "Where did you feel most at ease?",
];

/** The same line all day, a different one tomorrow. */
export const ofTheDay = (list: readonly string[], day: string): string =>
  list[Math.floor(Date.parse(day) / 86_400_000) % list.length] ?? "";
