// Cargo Sort rules: send unlocked words to the noun, verb or adjective ferry. Pure TypeScript.
import { createDifficulty, pick, record, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";

export const CARGO = { DURATION: 75, GOAL: 10, POINTS: 55, WAIT: 0.7, MAX_SCORE: 1000 } as const;
export const CARGO_TYPES = ["noun", "verb", "adjective"] as const;
export type CargoType = (typeof CARGO_TYPES)[number];
export type CargoWord = { id: string; word: string; part: string };
export type CargoState = {
  left: number;
  words: readonly CargoWord[];
  current: CargoWord;
  turn: number;
  loaded: number;
  loads: Record<CargoType, number>;
  score: number;
  difficulty: Difficulty;
  wait: number;
  note: { ok: boolean; text: string; part: CargoType | null } | null;
  outcome: "sorting" | "ended";
};
const next = (s: CargoState, rng: Rng) => {
  const pool = s.words.filter((w) => w.id !== s.current.id);
  s.current = pick(rng, pool.length ? pool : s.words);
  s.turn++;
  s.note = null;
};
export function createCargo(words: readonly CargoWord[], rng: Rng): CargoState {
  const usable = words.filter((w) => CARGO_TYPES.includes(w.part as CargoType));
  if (usable.length < 3) throw new Error("Uncover more nouns, verbs and adjectives first.");
  return { left: CARGO.DURATION, words: usable, current: pick(rng, usable), turn: 0, loaded: 0, loads: { noun: 0, verb: 0, adjective: 0 }, score: 0, difficulty: createDifficulty(), wait: 0, note: null, outcome: "sorting" };
}
export function answerCargo(s: CargoState, part: CargoType, rng: Rng) {
  if (s.outcome !== "sorting" || s.wait > 0) return null;
  const ok = s.current.part === part;
  record(s.difficulty, ok);
  if (ok) { s.loaded++; s.loads[part]++; s.score = Math.min(CARGO.MAX_SCORE, s.score + CARGO.POINTS + s.difficulty.level * 5); }
  s.note = { ok, part, text: ok ? `${s.current.word} is aboard the ${part} ferry.` : `${s.current.word} is an ${s.current.part === "adjective" ? "adjective" : s.current.part}. Try the next crate.` };
  s.wait = CARGO.WAIT;
  if (s.loaded >= CARGO.GOAL) s.outcome = "ended";
  return ok;
}
export function stepCargo(s: CargoState, dt: number, rng: Rng) {
  const events: ("loaded" | "returned" | "over")[] = [];
  if (s.outcome !== "sorting") return events;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    events.push(s.note?.ok ? "loaded" : "returned");
    next(s, rng);
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) { s.outcome = "ended"; events.push("over"); }
  return events;
}
