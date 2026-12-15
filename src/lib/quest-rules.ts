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
/** The age bands offered on each track. Twelve-year-olds can be in either school. */
export const AGE_BANDS = {
  primary: ["6-8", "9-11", "12"],
  secondary: ["12", "13-15", "16-18"],
} as const;
export const AGES = ["6-8", "9-11", "12", "13-15", "16-18"] as const;
export type Age = (typeof AGES)[number];
export function validAge(age: string) {
  return (AGES as readonly string[]).includes(age);
}
/** Under-13s need a parent's approval before any learning screen opens. */
export function needsParent(age: string) {
  return age === "6-8" || age === "9-11" || age === "12";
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
/** A typed answer one letter away from a longer word: worth a second try, not a miss. */
export function closeAnswer(answer: string, target: string) {
  const a = answer.trim().toLowerCase();
  const b = target.trim().toLowerCase();
  if (a === b || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const rest = (x: string, from: number) => x.slice(from);
  return (
    rest(a, i + 1) === rest(b, i + 1) ||
    rest(a, i) === rest(b, i + 1) ||
    rest(a, i + 1) === rest(b, i)
  );
}
export const REMINDER_DEFAULT_TIME = "17:00";
/**
 * Whether to show the review reminder. It is off unless the learner turned it on, waits for
 * their chosen local time, needs words that are due, and shows at most once a day.
 */
export function reminderDue(r: {
  on: boolean;
  time: string | null;
  /** The learner's local time now, as HH:MM, and local day, as YYYY-MM-DD. */
  now: string;
  today: string;
  /** The last local day the reminder was shown and closed. */
  seen: string | null;
  due: number;
}) {
  if (!r.on || r.due <= 0 || r.seen === r.today) return false;
  return r.now >= (r.time ?? REMINDER_DEFAULT_TIME);
}
