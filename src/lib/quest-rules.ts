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
export const REWARDS = { vocabulary: 20, review: 10, writing: 30, revision: 15, game: 5 } as const;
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
/** Mission games keep the streak and feed the daily goal; the two word games do not. */
export function isMission(game: string) {
  return MISSIONS.includes(game);
}
