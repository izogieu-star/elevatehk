// Sentence Bridge rules: arrange word tiles to lay a bridge. Pure TypeScript.
import { jumbleSentence, orderMatches } from "@/lib/lessonQuestions";
import { createDifficulty, pick, record, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";

export const BRIDGE_GAME = { DURATION: 90, GOAL: 4, POINTS: 110, WAIT: 0.9, MAX_SCORE: 1000 } as const;
export type BridgeWord = { id: string; word: string; example: string };
export type BridgeState = {
  left: number;
  words: readonly BridgeWord[];
  current: BridgeWord;
  tiles: string[];
  chosen: number[];
  turn: number;
  bridges: number;
  score: number;
  difficulty: Difficulty;
  wait: number;
  note: { ok: boolean; text: string } | null;
  outcome: "building" | "ended";
};
export function bridgeAnswer(s: BridgeState) { return s.chosen.map((i) => s.tiles[i] ?? "").join(" "); }
const next = (s: BridgeState, rng: Rng) => {
  const pool = s.words.filter((w) => w.id !== s.current.id);
  s.current = pick(rng, pool.length ? pool : s.words);
  s.tiles = jumbleSentence(s.current.example, s.turn + s.current.id.length);
  s.chosen = [];
  s.turn++;
  s.note = null;
};
export function createBridge(words: readonly BridgeWord[], rng: Rng): BridgeState {
  const usable = words.filter((w) => w.example.trim().split(/\s+/).length >= 3);
  if (!usable.length) throw new Error("Uncover a sentence before playing Sentence Bridge.");
  const current = pick(rng, usable);
  return { left: BRIDGE_GAME.DURATION, words: usable, current, tiles: jumbleSentence(current.example, current.id.length), chosen: [], turn: 0, bridges: 0, score: 0, difficulty: createDifficulty(), wait: 0, note: null, outcome: "building" };
}
export function pickBridgeTile(s: BridgeState, tile: number) {
  if (s.outcome !== "building" || s.wait > 0 || !s.tiles[tile] || s.chosen.includes(tile)) return false;
  s.chosen.push(tile); return true;
}
export function removeBridgeTile(s: BridgeState, position: number) {
  if (s.wait > 0) return false;
  s.chosen = s.chosen.filter((_, i) => i !== position); return true;
}
export function submitBridge(s: BridgeState, rng: Rng) {
  if (s.outcome !== "building" || s.wait > 0 || s.chosen.length !== s.tiles.length) return null;
  const ok = orderMatches(bridgeAnswer(s), s.current.example);
  record(s.difficulty, ok);
  if (ok) { s.bridges++; s.score = Math.min(BRIDGE_GAME.MAX_SCORE, s.score + BRIDGE_GAME.POINTS + s.difficulty.level * 10); }
  s.note = { ok, text: ok ? "Sentence complete. Another plank holds." : `This order needs another look: “${s.current.example}”.` };
  s.wait = BRIDGE_GAME.WAIT;
  if (s.bridges >= BRIDGE_GAME.GOAL) s.outcome = "ended";
  return ok;
}
export function stepBridge(s: BridgeState, dt: number, rng: Rng) {
  const events: ("laid" | "wobble" | "over")[] = [];
  if (s.outcome !== "building") return events;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    events.push(s.note?.ok ? "laid" : "wobble");
    next(s, rng);
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) { s.outcome = "ended"; events.push("over"); }
  return events;
}
