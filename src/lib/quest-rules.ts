import { MISSION_GAMES } from "@/game/registry";
export const INTERESTS = [
  "Gaming",
  "Music",
  "Sports",
  "Food",
  "Science",
  "Animals",
  "Art",
  "Travel",
] as const;
export const REWARDS = { vocabulary: 20, review: 10, writing: 50, revision: 15, game: 5 } as const;
export function hkDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function nextReview(correct: boolean, stage: number, last: string | null, today: string) {
  const intervals = [1, 3, 7, 14];
  const nextStage = correct ? (last === today ? stage : Math.min(stage + 1, 4)) : 0;
  const days = correct ? (intervals[Math.max(0, nextStage - 1)] ?? 14) : 1;
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return {
    stage: nextStage,
    due_date: d.toISOString().slice(0, 10),
    last_reviewed: today,
    correct,
  };
}
export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
export function meaningfulRevision(before: string, after: string) {
  const a = before.trim().split(/\s+/),
    b = after.trim().split(/\s+/);
  return a.reduce((n, w, i) => n + (w !== b[i] ? 1 : 0), Math.max(0, b.length - a.length)) >= 5;
}
export function matchesAnswer(answer: string, target: string) {
  return answer.trim().toLowerCase() === target.trim().toLowerCase();
}
export function validAge(age: string) {
  return ["12", "13-15", "16-18"].includes(age);
}
export function learningEligible(p: { onboarded: boolean; consent_status: string } | null) {
  return !!p?.onboarded && p.consent_status === "approved";
}
export function gameReward(already: number) {
  return Math.max(0, Math.min(5, 10 - already));
}
export function memoryScore(correct: number) {
  return Math.min(1000, Math.max(0, correct) * 10);
}
/** Finished mission games count as a little study time toward the daily goal. */
export const MISSION_MINUTES = 2;
const MISSIONS: readonly string[] = MISSION_GAMES;
/** Mission games keep the streak and feed the daily goal; the word games do not. */
export function isMission(game: string) {
  return MISSIONS.includes(game);
}
/** Leaderboard names are made up from these lists, so no learner ever types or shows a real name. */
const NAME_FIRST = [
  "Swift",
  "Bright",
  "Calm",
  "Bold",
  "Lucky",
  "Misty",
  "Sunny",
  "Quiet",
  "Brave",
  "Clever",
  "Golden",
  "Silver",
  "Jade",
  "Amber",
  "Cosmic",
  "Breezy",
  "Nimble",
  "Mellow",
  "Rapid",
  "Starry",
] as const;
const NAME_SECOND = [
  "Kite",
  "Lantern",
  "Tram",
  "Ferry",
  "Comet",
  "Sparrow",
  "Heron",
  "Cloud",
  "Pebble",
  "Bamboo",
  "Orchid",
  "Dragon",
  "Tiger",
  "Panda",
  "Falcon",
  "Koi",
  "Otter",
  "Summit",
  "Harbour",
  "Meteor",
] as const;
export function makeNickname(rng: () => number = Math.random) {
  const pick = (list: readonly string[]) => list[Math.floor(rng() * list.length)] ?? list[0]!;
  return `${pick(NAME_FIRST)} ${pick(NAME_SECOND)} ${10 + Math.floor(rng() * 90)}`;
}
export function makeGroupName(rng: () => number = Math.random) {
  const pick = (list: readonly string[]) => list[Math.floor(rng() * list.length)] ?? list[0]!;
  return `Team ${pick(NAME_FIRST)} ${pick(NAME_SECOND)}`;
}
/** Six characters that are easy to read aloud: no 0, 1, I or O. */
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeGroupCode(rng: () => number = Math.random) {
  return Array.from(
    { length: 6 },
    () => CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)] ?? "A",
  ).join("");
}
export const cleanGroupCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const GROUP_LIMITS = { PER_LEARNER: 5, MEMBERS: 50 } as const;
/** How well a word is known, from its review stage (0 to 4). */
export function mastery(stage: number, correct: boolean) {
  if (!correct && stage === 0) return { level: 1, label: "Shaky" } as const;
  if (stage <= 1) return { level: 2, label: "Growing" } as const;
  if (stage <= 3) return { level: 3, label: "Strong" } as const;
  return { level: 4, label: "Mastered" } as const;
}
