// Star Weave rules: drag a line through the letters on a wheel to weave words. Pure TypeScript.
import type { Rng } from "./questions";
import { createDifficulty, record, shuffle, type Difficulty } from "./difficulty";
import { WHEELS, type Wheel } from "./weave-bank";
export const WEAVE = {
  DURATION: 90,
  MIN_LETTERS: 3,
  /** Wheels grow from four letters to seven over these levels. */
  LEVELS: 5,
  /** Constellations to light for the mission to count as complete. */
  GOAL: 3,
  /** A word in a slot earns this for every letter after the second. */
  LETTER_POINTS: 10,
  BONUS_POINTS: 5,
  CLEAR_POINTS: 25,
  /** Seconds given back for lighting a constellation; the clock never goes above DURATION. */
  CLEAR_SECONDS: 25,
  HINT_COST: 15,
  SWAP_TIME: 1.4,
  NOTE_TIME: 1.2,
  RADIUS: 2.1,
  /** How close the pointer must be to a letter's centre to pick it up. */
  REACH: 0.74,
  MAX_SCORE: 1000,
} as const;
export type Verdict = "word" | "bonus" | "again" | "miss";
export type WeaveEvent = "lit" | "dawn";
export type WeaveState = {
  left: number;
  level: number;
  /** Highest level reached this round: saved as the mission stage. */
  top: number;
  wheel: Wheel;
  /** The wheel's letters in the order they sit on the ring. */
  letters: string[];
  found: string[];
  bonus: string[];
  /** How many letters of each unfound word a hint has shown. */
  hints: Record<string, number>;
  /** Ring positions joined so far, in order. */
  trace: number[];
  note: { kind: Verdict; word: string; points: number; t: number } | null;
  /** Counts down while a finished wheel makes way for the next. */
  swap: number;
  fresh: boolean;
  age: number;
  lit: number;
  woven: number;
  hintsUsed: number;
  seen: string[];
  difficulty: Difficulty;
  score: number;
  outcome: "weaving" | "dawn";
};
/** Where letter `i` of `n` sits: evenly round a ring, the first at the top. */
export function spot(i: number, n: number) {
  const a = (i / Math.max(1, n)) * Math.PI * 2;
  return { x: Math.sin(a) * WEAVE.RADIUS, y: Math.cos(a) * WEAVE.RADIUS };
}
/** The letter under a point on the wheel, or -1. */
export function letterAt(x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const p = spot(i, n);
    if (Math.hypot(p.x - x, p.y - y) <= WEAVE.REACH) return i;
  }
  return -1;
}
function deal(level: number, seen: readonly string[], rng: Rng) {
  const all = WHEELS[Math.min(WEAVE.LEVELS, Math.max(1, level)) - 1] ?? [];
  const unseen = all.filter((w) => !seen.includes(w.letters));
  const pool = unseen.length ? unseen : all;
  const wheel = pool[Math.floor(rng() * pool.length)];
  if (!wheel) throw new Error("No wheel for this level.");
  return { wheel, letters: scramble(wheel.letters, rng) };
}
/** A new order that never spells the wheel's longest word outright. */
function scramble(word: string, rng: Rng) {
  let letters = shuffle(rng, word.split(""));
  for (let i = 0; i < 6 && letters.join("") === word; i++) letters = shuffle(rng, letters);
  return letters;
}
export function createWeave(rng: Rng): WeaveState {
  const first = deal(1, [], rng);
  return {
    left: WEAVE.DURATION,
    level: 1,
    top: 1,
    ...first,
    found: [],
    bonus: [],
    hints: {},
    trace: [],
    note: null,
    swap: 0,
    fresh: false,
    age: 0,
    lit: 0,
    woven: 0,
    hintsUsed: 0,
    seen: [first.wheel.letters],
    difficulty: createDifficulty(),
    score: 0,
    outcome: "weaving",
  };
}
const open = (s: WeaveState) => s.outcome === "weaving" && s.swap <= 0;
export const traced = (s: WeaveState) => s.trace.map((i) => s.letters[i] ?? "").join("");
/** The pointer reaches letter `i`: join it, or step back when it is the letter before the last. */
export function touch(s: WeaveState, i: number): "add" | "back" | null {
  if (!open(s) || s.letters[i] === undefined) return null;
  if (s.trace.length > 1 && s.trace[s.trace.length - 2] === i) {
    s.trace.pop();
    return "back";
  }
  if (s.trace.includes(i)) return null;
  s.trace.push(i);
  return "add";
}
/** Keyboard: join the next free copy of a letter. */
export function typeLetter(s: WeaveState, letter: string) {
  const i = s.letters.findIndex((l, at) => l === letter.toLowerCase() && !s.trace.includes(at));
  return i < 0 ? null : touch(s, i);
}
export function backspace(s: WeaveState) {
  if (open(s)) s.trace.pop();
}
const add = (s: WeaveState, points: number) =>
  (s.score = Math.max(0, Math.min(WEAVE.MAX_SCORE, s.score + points)));
/** Let go of the line. Under three letters nothing happens; otherwise the word is judged. */
export function release(s: WeaveState): Verdict | null {
  if (!open(s)) return null;
  const word = traced(s);
  s.trace = [];
  if (word.length < WEAVE.MIN_LETTERS) return null;
  let kind: Verdict = "miss";
  let points = 0;
  if (s.found.includes(word) || s.bonus.includes(word)) kind = "again";
  else if (s.wheel.targets.includes(word)) {
    kind = "word";
    points = (word.length - 2) * WEAVE.LETTER_POINTS;
    s.found.push(word);
  } else if (s.wheel.extras.includes(word)) {
    kind = "bonus";
    points = WEAVE.BONUS_POINTS;
    s.bonus.push(word);
  }
  if (kind === "word" || kind === "bonus") {
    s.woven++;
    record(s.difficulty, true);
  } else if (kind === "miss") record(s.difficulty, false);
  if (kind === "word" && s.found.length >= s.wheel.targets.length) {
    points += WEAVE.CLEAR_POINTS;
    s.lit++;
    s.swap = WEAVE.SWAP_TIME;
    s.fresh = true;
  }
  add(s, points);
  s.note = { kind, word, points, t: WEAVE.NOTE_TIME };
  return kind;
}
const hintable = (s: WeaveState) =>
  s.wheel.targets.find((t) => !s.found.includes(t) && (s.hints[t] ?? 0) < t.length - 1);
export const canHint = (s: WeaveState) =>
  open(s) && s.score >= WEAVE.HINT_COST && hintable(s) !== undefined;
/** Show the next letter of the shortest unfound word. It always costs points, never the last letter. */
export function hint(s: WeaveState) {
  const word = canHint(s) ? hintable(s) : undefined;
  if (!word) return null;
  const shown = (s.hints[word] ?? 0) + 1;
  s.hints[word] = shown;
  s.hintsUsed++;
  add(s, -WEAVE.HINT_COST);
  return word.slice(0, shown);
}
/** Move the letters round the ring; free. */
export function mix(s: WeaveState, rng: Rng) {
  if (!open(s)) return false;
  s.trace = [];
  s.letters = shuffle(rng, s.letters);
  return true;
}
/** The word slots as shown: found words in full, others blank except for hinted letters. */
export function slots(s: WeaveState) {
  return s.wheel.targets.map((word) => {
    const found = s.found.includes(word);
    const shown = found ? word.length : (s.hints[word] ?? 0);
    return { found, letters: word.split("").map((ch, i) => (i < shown ? ch : "")) };
  });
}
export function noteText(note: NonNullable<WeaveState["note"]>) {
  return note.kind === "word"
    ? `${note.word.toUpperCase()} +${note.points}`
    : note.kind === "bonus"
      ? `Bonus +${note.points}`
      : note.kind === "again"
        ? "Already found"
        : "Not a word";
}
export function stepWeave(s: WeaveState, dt: number, rng: Rng) {
  const events: WeaveEvent[] = [];
  if (s.outcome !== "weaving") return events;
  s.age += dt;
  if (s.note && (s.note.t -= dt) <= 0) s.note = null;
  if (s.fresh) {
    s.fresh = false;
    events.push("lit");
  }
  if (s.swap > 0) {
    // The clock waits while one wheel makes way for the next, a level harder.
    s.swap -= dt;
    if (s.swap > 0) return events;
    s.swap = 0;
    s.level = Math.min(WEAVE.LEVELS, s.level + 1);
    s.top = Math.max(s.top, s.level);
    s.left = Math.min(WEAVE.DURATION, s.left + WEAVE.CLEAR_SECONDS);
    Object.assign(s, deal(s.level, s.seen, rng));
    s.seen.push(s.wheel.letters);
    s.found = [];
    s.bonus = [];
    s.hints = {};
    s.trace = [];
    s.age = 0;
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) {
    s.outcome = "dawn";
    s.trace = [];
    events.push("dawn");
  }
  return events;
}
