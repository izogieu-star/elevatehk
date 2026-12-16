// Beacon Keeper rules: hear and spell unlocked words to guide ships home. Pure TypeScript.
import { matchesAnswer } from "@/lib/quest-rules";
import { createDifficulty, pick, record, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";

export const BEACON = { DURATION: 90, GOAL: 5, POINTS: 80, WAIT: 0.85, MAX_SCORE: 1000 } as const;
export type BeaconWord = { id: string; word: string; meaning: string };
export type BeaconState = {
  left: number;
  words: readonly BeaconWord[];
  current: BeaconWord;
  turn: number;
  ships: number;
  score: number;
  difficulty: Difficulty;
  wait: number;
  note: { ok: boolean; text: string } | null;
  age: number;
  outcome: "watching" | "ended";
};
const next = (s: BeaconState, rng: Rng) => {
  s.current = pick(rng, s.words.filter((w) => w.id !== s.current.id).length ? s.words.filter((w) => w.id !== s.current.id) : s.words);
  s.turn++;
  s.note = null;
};
export function createBeacon(words: readonly BeaconWord[], rng: Rng): BeaconState {
  if (!words.length) throw new Error("Uncover a word before playing Beacon Keeper.");
  return { left: BEACON.DURATION, words, current: pick(rng, words), turn: 0, ships: 0, score: 0, difficulty: createDifficulty(), wait: 0, note: null, age: 0, outcome: "watching" };
}
export function answerBeacon(s: BeaconState, answer: string, rng: Rng) {
  if (s.outcome !== "watching" || s.wait > 0) return null;
  const ok = matchesAnswer(answer, s.current.word);
  record(s.difficulty, ok);
  if (ok) {
    s.ships++;
    s.score = Math.min(BEACON.MAX_SCORE, s.score + BEACON.POINTS + s.difficulty.level * 10);
  }
  s.note = { ok, text: ok ? "Spelling received. The ship is turning home." : `The word was “${s.current.word}”. The ship waits in the mist.` };
  s.wait = BEACON.WAIT;
  if (s.ships >= BEACON.GOAL) s.outcome = "ended";
  return ok;
}
export function stepBeacon(s: BeaconState, dt: number, rng: Rng) {
  const events: ("dock" | "mist" | "over")[] = [];
  if (s.outcome !== "watching") return events;
  s.age += dt;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    events.push(s.note?.ok ? "dock" : "mist");
    next(s, rng);
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) { s.outcome = "ended"; events.push("over"); }
  return events;
}
