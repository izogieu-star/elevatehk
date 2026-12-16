// Word Match rules: pair each word with its meaning against the clock. Pure TypeScript.
import type { Rng } from "./questions";
import { shuffle } from "./difficulty";
export const MATCH = {
  DURATION: 60,
  ROWS: 4,
  CLEAR_TIME: 0.5,
  MISS_TIME: 0.45,
  /** Seconds lost for a wrong pair. */
  PENALTY: 2,
  POINTS: 10,
  /** The multiplier grows by one for every this many pairs in a row. */
  COMBO_STEP: 3,
  MAX_MULT: 4,
  GOAL_BONUS: 50,
  MAX_SCORE: 1000,
  MIN_WORDS: 4,
} as const;
/** Easier settings for Primary learners: fewer tiles and a softer time penalty. */
export const MATCH_GENTLE = { ROWS: 3, PENALTY: 1 } as const;
export type MatchWord = { id: string; word: string; meaning: string };
export type Tile = { word: number; state: "idle" | "clearing" | "miss"; t: number; age: number };
export type Side = 0 | 1;
export type MatchEvent = "cleared" | "time";
export type MatchState = {
  left: number;
  words: readonly MatchWord[];
  /** columns[0] holds the words, columns[1] the meanings. */
  columns: [(Tile | null)[], (Tile | null)[]];
  pick: { side: Side; slot: number } | null;
  combo: number;
  bestCombo: number;
  pairs: number;
  misses: number;
  tally: { hits: number; misses: number }[];
  /** Pairs to clear for a staircase step; null in the games hall, where the clock decides. */
  goal: number | null;
  /** Primary pool: fewer tiles and a softer time penalty. */
  gentle: boolean;
  score: number;
  outcome: "matching" | "cleared" | "time";
};
export function multiplier(combo: number) {
  return Math.min(MATCH.MAX_MULT, 1 + Math.floor(Math.max(0, combo - 1) / MATCH.COMBO_STEP));
}
const tile = (word: number): Tile => ({ word, state: "idle", t: 0, age: 0 });
export function createMatch(
  words: readonly MatchWord[],
  rng: Rng,
  goal: number | null = null,
  gentle = false,
): MatchState {
  if (words.length < MATCH.MIN_WORDS) throw new Error("At least four words are needed.");
  const rows = Math.min(gentle ? MATCH_GENTLE.ROWS : MATCH.ROWS, words.length);
  const first = shuffle(
    rng,
    words.map((_, i) => i),
  ).slice(0, rows);
  return {
    left: MATCH.DURATION,
    words,
    columns: [first.map(tile), shuffle(rng, first).map(tile)],
    pick: null,
    combo: 0,
    bestCombo: 0,
    pairs: 0,
    misses: 0,
    tally: words.map(() => ({ hits: 0, misses: 0 })),
    goal,
    gentle,
    score: 0,
    outcome: "matching",
  };
}
/** Tap a tile. The first tap selects; a tap on the other column tries the pair. */
export function tapMatch(
  s: MatchState,
  side: Side,
  slot: number,
): "select" | "match" | "miss" | null {
  const hit = s.columns[side][slot];
  if (s.outcome !== "matching" || !hit || hit.state !== "idle") return null;
  if (!s.pick || s.pick.side === side) {
    s.pick = s.pick?.side === side && s.pick.slot === slot ? null : { side, slot };
    return "select";
  }
  const other = s.columns[s.pick.side][s.pick.slot];
  s.pick = null;
  if (!other || other.state !== "idle") return null;
  const word = side === 0 ? hit : other;
  const count = s.tally[word.word];
  if (hit.word === other.word) {
    hit.state = other.state = "clearing";
    hit.t = other.t = MATCH.CLEAR_TIME;
    s.combo++;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.pairs++;
    if (count) count.hits++;
    s.score = Math.min(MATCH.MAX_SCORE, s.score + MATCH.POINTS * multiplier(s.combo));
    return "match";
  }
  hit.state = other.state = "miss";
  hit.t = other.t = MATCH.MISS_TIME;
  s.combo = 0;
  s.misses++;
  if (count) count.misses++;
  s.left = Math.max(0, s.left - (s.gentle ? MATCH_GENTLE.PENALTY : MATCH.PENALTY));
  return "miss";
}
/** The next word to bring in: one not on the board, favouring the least practised. */
function nextWord(s: MatchState, leaving: number, rng: Rng) {
  const onBoard = new Set(s.columns[0].flatMap((t) => (t && t.word !== leaving ? [t.word] : [])));
  const free = s.words.map((_, i) => i).filter((i) => !onBoard.has(i) && i !== leaving);
  if (!free.length) return leaving;
  const least = Math.min(...free.map((i) => s.tally[i]?.hits ?? 0));
  const pool = free.filter((i) => (s.tally[i]?.hits ?? 0) === least);
  return pool[Math.floor(rng() * pool.length)] ?? leaving;
}
export function stepMatch(s: MatchState, dt: number, rng: Rng) {
  const events: MatchEvent[] = [];
  if (s.outcome !== "matching") return events;
  s.left = Math.max(0, s.left - dt);
  for (const column of s.columns)
    for (const t of column) {
      if (!t) continue;
      t.age += dt;
      if (t.state === "idle") continue;
      t.t -= dt;
      if (t.t <= 0 && t.state === "miss") t.state = "idle";
    }
  // A cleared pair makes room for a new word and its meaning.
  s.columns[0].forEach((t, slot) => {
    if (!t || t.state !== "clearing" || t.t > 0) return;
    const twin = s.columns[1].findIndex((x) => x?.state === "clearing" && x.word === t.word);
    const word = nextWord(s, t.word, rng);
    s.columns[0][slot] = tile(word);
    if (twin >= 0) s.columns[1][twin] = tile(word);
  });
  if (s.goal !== null && s.pairs >= s.goal) {
    s.outcome = "cleared";
    s.score = Math.min(MATCH.MAX_SCORE, s.score + MATCH.GOAL_BONUS + Math.floor(s.left));
    events.push("cleared");
  } else if (s.left <= 0) {
    s.outcome = "time";
    events.push("time");
  }
  return events;
}
/** The one-line recap: how many different words were paired, and the word missed most. */
export function recap(s: MatchState) {
  let worst = -1;
  s.tally.forEach((t, i) => {
    if (t.misses > 0 && t.misses > (s.tally[worst]?.misses ?? 0)) worst = i;
  });
  const tries = s.pairs + s.misses;
  return {
    practised: s.tally.filter((t) => t.hits > 0).length,
    review: s.words[worst]?.word ?? null,
    accuracy: tries ? Math.round((s.pairs / tries) * 100) : 0,
  };
}
