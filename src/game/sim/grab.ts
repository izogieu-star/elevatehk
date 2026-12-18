// Letter Grab rules: a meaning is shown with scrambled letter tiles; put the tiles in order to
// spell the word. A hint sets the next letter in place at a cost. Pure TypeScript.
import { createDifficulty, record, shuffle, type Difficulty } from "./difficulty";
import type { Asked, Rng } from "./questions";
export const GRAB = {
  DURATION: 90,
  GOAL: 8,
  GOAL_GENTLE: 6,
  POINTS: 100,
  /** Extra points for a quick answer, fading to nothing over SPEED_TIME seconds. */
  SPEED: 100,
  SPEED_TIME: 15,
  HINT_COST: 30,
  WAIT: 0.9,
  NOTE_TIME: 1.6,
  MIN_WORDS: 4,
  MAX_LETTERS: 11,
  MAX_LETTERS_GENTLE: 7,
  MAX_SCORE: 20000,
} as const;
export type GrabWord = { id: string; word: string; meaning: string };
export type GrabVerdict = "right" | "wrong" | "hint";
export type GrabState = {
  pool: readonly GrabWord[];
  gentle: boolean;
  left: number;
  word: GrabWord;
  /** The word's letters, scrambled. */
  tiles: string[];
  /** Tile positions placed so far, in order. */
  placed: number[];
  /** How many leading letters a hint has fixed in place. */
  locked: number;
  hinted: boolean;
  slipped: boolean;
  age: number;
  turn: number;
  solved: number;
  score: number;
  wait: number;
  note: { kind: GrabVerdict; text: string; t: number } | null;
  log: Asked[];
  recent: string[];
  difficulty: Difficulty;
  cheer: boolean;
  outcome: "grabbing" | "ended";
};
/** The uncovered words this game can use: one plain word, not too long. */
export function grabWords<T extends GrabWord>(words: readonly T[], gentle = false): T[] {
  const max = gentle ? GRAB.MAX_LETTERS_GENTLE : GRAB.MAX_LETTERS;
  return words.filter((w) => /^[a-z]{3,}$/.test(w.word) && w.word.length <= max);
}
export const grabGoal = (gentle: boolean) => (gentle ? GRAB.GOAL_GENTLE : GRAB.GOAL);
/** The longest word a level asks for; harder levels allow longer words. */
const reach = (level: number) => [4, 5, 7, 9, GRAB.MAX_LETTERS][level - 1] ?? GRAB.MAX_LETTERS;
function deal(s: Pick<GrabState, "pool" | "recent" | "difficulty">, rng: Rng) {
  const fresh = s.pool.filter((w) => !s.recent.includes(w.id));
  const from = fresh.length ? fresh : s.pool;
  const fit = from.filter((w) => w.word.length <= reach(s.difficulty.level));
  // When nothing is short enough, take the shortest words there are.
  const least = Math.min(...from.map((w) => w.word.length));
  const pickFrom = fit.length ? fit : from.filter((w) => w.word.length === least);
  const word = pickFrom[Math.floor(rng() * pickFrom.length)] ?? from[0]!;
  let tiles = shuffle(rng, [...word.word]);
  for (let i = 0; i < 6 && tiles.join("") === word.word; i++) tiles = shuffle(rng, tiles);
  if (tiles.join("") === word.word) tiles.reverse();
  return { word, tiles };
}
export function createGrab(words: readonly GrabWord[], rng: Rng, gentle = false): GrabState {
  const pool = grabWords(words, gentle);
  if (pool.length < GRAB.MIN_WORDS) throw new Error("Uncover more words before playing Letter Grab.");
  const base = { pool, recent: [] as string[], difficulty: createDifficulty() };
  if (gentle) base.difficulty.level = base.difficulty.top = 1;
  const first = deal(base, rng);
  return {
    ...base,
    ...first,
    recent: [first.word.id],
    gentle,
    left: GRAB.DURATION,
    placed: [],
    locked: 0,
    hinted: false,
    slipped: false,
    age: 0,
    turn: 0,
    solved: 0,
    score: 0,
    wait: 0,
    note: null,
    log: [],
    cheer: false,
    outcome: "grabbing",
  };
}
const open = (s: GrabState) => s.outcome === "grabbing" && s.wait <= 0;
export const spelled = (s: GrabState) => s.placed.map((i) => s.tiles[i] ?? "").join("");
function settle(s: GrabState): GrabVerdict | null {
  if (s.placed.length < s.tiles.length) return null;
  if (spelled(s) !== s.word.word) {
    s.placed = s.placed.slice(0, s.locked);
    if (!s.slipped) record(s.difficulty, false);
    s.slipped = true;
    s.note = { kind: "wrong", text: "Not that order. Try again.", t: GRAB.NOTE_TIME };
    return "wrong";
  }
  const clean = !s.hinted && !s.slipped;
  if (clean) record(s.difficulty, true);
  const speed = Math.round(GRAB.SPEED * Math.max(0, 1 - s.age / GRAB.SPEED_TIME));
  const points = GRAB.POINTS + (s.hinted ? 0 : speed);
  s.score = Math.min(GRAB.MAX_SCORE, s.score + points);
  s.solved++;
  s.log.push({ word: s.word.word, ok: clean });
  s.wait = GRAB.WAIT;
  s.cheer = true;
  s.note = { kind: "right", text: `${s.word.word} +${points}`, t: GRAB.NOTE_TIME };
  return "right";
}
/** Put tile `i` in the next empty box; a full row is checked at once. */
export function placeTile(s: GrabState, i: number): GrabVerdict | "placed" | null {
  if (!open(s) || s.tiles[i] === undefined || s.placed.includes(i)) return null;
  s.placed.push(i);
  return settle(s) ?? "placed";
}
/** Type a letter: the first unused tile carrying it is placed. */
export function typeTile(s: GrabState, letter: string) {
  const i = s.tiles.findIndex((t, at) => t === letter.toLowerCase() && !s.placed.includes(at));
  return i < 0 ? null : placeTile(s, i);
}
/** Take back the last letter placed by hand. */
export function takeBack(s: GrabState) {
  if (!open(s) || s.placed.length <= s.locked) return false;
  s.placed.pop();
  return true;
}
/** Set the next letter in place. Costs points, and the word no longer earns a speed bonus. */
export function hintGrab(s: GrabState): GrabVerdict | null {
  if (!open(s) || s.locked >= s.tiles.length) return null;
  const placed: number[] = [];
  for (const letter of s.word.word.slice(0, s.locked + 1)) {
    const i = s.tiles.findIndex((t, at) => t === letter && !placed.includes(at));
    if (i < 0) return null;
    placed.push(i);
  }
  s.placed = placed;
  s.locked++;
  s.hinted = true;
  s.score = Math.max(0, s.score - GRAB.HINT_COST);
  s.note = { kind: "hint", text: `Letter set · −${GRAB.HINT_COST}`, t: GRAB.NOTE_TIME };
  return settle(s) ?? "hint";
}
export type GrabEvent = "grabbed" | "over";
export function stepGrab(s: GrabState, dt: number, rng: Rng): GrabEvent[] {
  const events: GrabEvent[] = [];
  if (s.outcome !== "grabbing") return events;
  if (s.cheer) {
    s.cheer = false;
    events.push("grabbed");
  }
  if (s.note && (s.note.t -= dt) <= 0) s.note = null;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    const next = deal(s, rng);
    s.word = next.word;
    s.tiles = next.tiles;
    s.recent = [...s.recent, next.word.id].slice(-Math.max(1, s.pool.length - 1));
    s.placed = [];
    s.locked = 0;
    s.hinted = false;
    s.slipped = false;
    s.age = 0;
    s.turn++;
    return events;
  }
  s.age += dt;
  s.left -= dt;
  if (s.left <= 0) {
    s.left = 0;
    s.outcome = "ended";
    events.push("over");
  }
  return events;
}
