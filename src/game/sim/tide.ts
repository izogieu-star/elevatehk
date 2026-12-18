// Word Tide rules: type as many words as you can that begin with the stem the tide brings in.
// Three short rounds, each with a new stem. Pure TypeScript.
import { createDifficulty, pick, record, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";
export const TIDE = {
  ROUNDS: 3,
  ROUND_TIME: 30,
  /** Words to find over the three rounds for the mission to count as complete. */
  GOAL: 12,
  GOAL_GENTLE: 8,
  /** Each word length has a ring that holds this many words. */
  PER_SIZE: 3,
  RING_BONUS: 100,
  MAX_LETTERS: 12,
  NOTE_TIME: 1.8,
  /** The pause between rounds; the clock waits. */
  REST: 2.4,
  MAX_SCORE: 20000,
} as const;
/** The word-length rings, shortest first. */
export const SIZES = ["3-4", "5", "6", "7", "8", "9", "10+"] as const;
export type TideStem = { stem: string; level: number; words: ReadonlySet<string> };
export type TideVerdict = "word" | "again" | "full" | "unknown" | "short";
export type TideState = {
  bank: readonly TideStem[];
  gentle: boolean;
  /** Seconds left in this round. */
  left: number;
  round: number;
  stem: TideStem;
  /** Letters typed after the stem. */
  typed: string;
  /** Words found this round. */
  found: string[];
  rings: number[];
  /** Words found over the whole game. */
  words: number;
  score: number;
  last: { word: string; points: number; n: number } | null;
  note: { kind: TideVerdict; text: string; t: number } | null;
  rest: number;
  used: string[];
  difficulty: Difficulty;
  cheer: boolean;
  outcome: "diving" | "ended";
};
export const sizeOf = (length: number) => (length <= 4 ? 0 : Math.min(SIZES.length - 1, length - 4));
/** Longer words are worth more. */
export const tidePoints = (length: number) => 20 * length - 10;
export const tideGoal = (gentle: boolean) => (gentle ? TIDE.GOAL_GENTLE : TIDE.GOAL);
function deal(s: Pick<TideState, "bank" | "gentle" | "used" | "difficulty">, rng: Rng): TideStem {
  // Primary rounds stay on the easiest stems; otherwise the stem follows the level reached.
  const level = s.gentle ? 1 : s.difficulty.level;
  const fresh = s.bank.filter((b) => !s.used.includes(b.stem));
  const from = fresh.length ? fresh : s.bank;
  const gap = Math.min(...from.map((b) => Math.abs(b.level - level)));
  return pick(
    rng,
    from.filter((b) => Math.abs(b.level - level) === gap),
  );
}
export function createTide(bank: readonly TideStem[], rng: Rng, gentle = false): TideState {
  if (!bank.length) throw new Error("Word Tide has no words to play with.");
  const base = { bank, gentle, used: [] as string[], difficulty: createDifficulty() };
  const stem = deal(base, rng);
  return {
    ...base,
    used: [stem.stem],
    left: TIDE.ROUND_TIME,
    round: 1,
    stem,
    typed: "",
    found: [],
    rings: SIZES.map(() => 0),
    words: 0,
    score: 0,
    last: null,
    note: null,
    rest: 0,
    cheer: false,
    outcome: "diving",
  };
}
const open = (s: TideState) => s.outcome === "diving" && s.rest <= 0;
export function typeLetter(s: TideState, letter: string) {
  const ch = letter.toLowerCase();
  if (!open(s) || !/^[a-z]$/.test(ch)) return false;
  if (s.stem.stem.length + s.typed.length >= TIDE.MAX_LETTERS) return false;
  s.typed += ch;
  return true;
}
export function erase(s: TideState, all = false) {
  if (!open(s) || !s.typed) return false;
  s.typed = all ? "" : s.typed.slice(0, -1);
  return true;
}
const say = (s: TideState, kind: TideVerdict, text: string): TideVerdict => {
  s.note = { kind, text, t: TIDE.NOTE_TIME };
  return kind;
};
/** Enter the typed word. Only a new, real word whose ring still has room scores. */
export function submitTide(s: TideState): TideVerdict | null {
  if (!open(s)) return null;
  const word = s.stem.stem + s.typed;
  if (!s.typed || word.length < 3) return say(s, "short", "Add more letters.");
  s.typed = "";
  if (s.found.includes(word)) return say(s, "again", "You already typed that word.");
  if (!s.stem.words.has(word)) {
    record(s.difficulty, false);
    return say(s, "unknown", `“${word}” isn’t in our word book.`);
  }
  const ring = sizeOf(word.length);
  if ((s.rings[ring] ?? 0) >= TIDE.PER_SIZE)
    return say(s, "full", `The ${SIZES[ring]}-letter ring is full. Try another length.`);
  s.rings[ring] = (s.rings[ring] ?? 0) + 1;
  s.found.push(word);
  s.words++;
  record(s.difficulty, true);
  const filled = s.rings[ring] === TIDE.PER_SIZE;
  const points = tidePoints(word.length) + (filled ? TIDE.RING_BONUS : 0);
  s.score = Math.min(TIDE.MAX_SCORE, s.score + points);
  s.last = { word, points, n: s.words };
  if (filled) s.cheer = true;
  return say(s, "word", `${word} +${points}`);
}
export type TideEvent = "ring" | "round" | "over";
export function stepTide(s: TideState, dt: number, rng: Rng): TideEvent[] {
  const events: TideEvent[] = [];
  if (s.outcome !== "diving") return events;
  if (s.cheer) {
    s.cheer = false;
    events.push("ring");
  }
  if (s.note && (s.note.t -= dt) <= 0) s.note = null;
  if (s.rest > 0) {
    s.rest -= dt;
    if (s.rest > 0) return events;
    s.round++;
    s.stem = deal(s, rng);
    s.used.push(s.stem.stem);
    s.left = TIDE.ROUND_TIME;
    s.found = [];
    s.rings = SIZES.map(() => 0);
    s.typed = "";
    s.last = null;
    return events;
  }
  s.left -= dt;
  if (s.left > 0) return events;
  s.left = 0;
  s.typed = "";
  if (s.round < TIDE.ROUNDS) {
    s.rest = TIDE.REST;
    events.push("round");
  } else {
    s.outcome = "ended";
    events.push("over");
  }
  return events;
}
