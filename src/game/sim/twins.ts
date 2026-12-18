// Twin Words rules: a word sits at the top of a notepad; circle the word or words in the list
// that mean the same. Quick, right answers fill the page. Pure TypeScript.
import { createDifficulty, record, shuffle, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";
export const TWINS = {
  DURATION: 90,
  GOAL: 8,
  /** Points for each twin circled. */
  POINTS: 100,
  /** Extra points for a quick word, fading to nothing over SPEED_TIME seconds. */
  SPEED: 150,
  SPEED_TIME: 8,
  WAIT: 1,
  MIN_WORDS: 4,
  MAX_SCORE: 20000,
} as const;
export type TwinWord = {
  id: string;
  word: string;
  synonyms: readonly string[];
  antonyms: readonly string[];
};
export type TwinQuestion = { word: TwinWord; options: string[]; twins: number[] };
export type TwinState = {
  pool: readonly TwinWord[];
  left: number;
  q: TwinQuestion;
  /** Twins circled so far, and the wrong word tapped, if any. */
  circled: number[];
  crossed: number | null;
  age: number;
  turn: number;
  solved: number;
  score: number;
  wait: number;
  note: { ok: boolean; text: string } | null;
  recent: string[];
  difficulty: Difficulty;
  cheer: boolean;
  outcome: "editing" | "ended";
};
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** The uncovered words that have at least one word of the same meaning. */
export const twinWords = <T extends TwinWord>(words: readonly T[]) =>
  words.filter((w) => w.synonyms.length > 0);
/** How many words a level lists, and how many of them are twins. */
export const twinShape = (level: number) =>
  ({ options: [2, 3, 4, 5, 5][level - 1] ?? 5, twins: level >= 3 ? 2 : 1 }) as const;
export function makeTwins(word: TwinWord, pool: readonly TwinWord[], level: number, rng: Rng) {
  const shape = twinShape(level);
  const right = shuffle(rng, word.synonyms).slice(0, shape.twins);
  const taken = (list: readonly string[], c: string) => list.some((x) => same(x, c));
  // The word's own opposite is the trap on harder levels; the rest come from other words.
  // A word that shares a meaning with this one is left out, so no wrong choice is also right.
  const kin = (w: TwinWord) =>
    taken(word.synonyms, w.word) ||
    taken(w.synonyms, word.word) ||
    w.synonyms.some((x) => taken(word.synonyms, x));
  const others = shuffle(
    rng,
    pool
      .filter((w) => w.id !== word.id && !kin(w))
      .flatMap((w) => [...w.synonyms, ...w.antonyms]),
  );
  const wrong: string[] = [];
  for (const c of [...(level >= 4 ? word.antonyms.slice(0, 1) : []), ...others]) {
    if (right.length + wrong.length >= Math.max(shape.options, right.length + 1)) break;
    if (same(c, word.word) || taken(word.synonyms, c) || taken(wrong, c)) continue;
    wrong.push(c);
  }
  const options = shuffle(rng, [...right, ...wrong]);
  return {
    word,
    options,
    twins: options.flatMap((o, i) => (taken(right, o) ? [i] : [])),
  } satisfies TwinQuestion;
}
function deal(s: Pick<TwinState, "pool" | "recent" | "difficulty">, rng: Rng) {
  const fresh = s.pool.filter((w) => !s.recent.includes(w.id));
  const from = fresh.length ? fresh : s.pool;
  const word = from[Math.floor(rng() * from.length)] ?? from[0]!;
  return makeTwins(word, s.pool, s.difficulty.level, rng);
}
export function createTwins(words: readonly TwinWord[], rng: Rng): TwinState {
  const pool = twinWords(words);
  if (pool.length < TWINS.MIN_WORDS) throw new Error("Uncover more words before playing Twin Words.");
  const base = { pool, recent: [] as string[], difficulty: createDifficulty() };
  base.difficulty.level = base.difficulty.top = 1;
  const q = deal(base, rng);
  return {
    ...base,
    q,
    recent: [q.word.id],
    left: TWINS.DURATION,
    circled: [],
    crossed: null,
    age: 0,
    turn: 0,
    solved: 0,
    score: 0,
    wait: 0,
    note: null,
    cheer: false,
    outcome: "editing",
  };
}
/** Tap word `i` on the notepad. A wrong word ends this page; every twin must be circled to finish it. */
export function circle(s: TwinState, i: number): "twin" | "done" | "wrong" | null {
  if (s.outcome !== "editing" || s.wait > 0 || s.q.options[i] === undefined) return null;
  if (s.circled.includes(i)) return null;
  if (!s.q.twins.includes(i)) {
    s.crossed = i;
    record(s.difficulty, false);
    const twins = s.q.twins.map((t) => `“${s.q.options[t]}”`).join(" and ");
    s.note = { ok: false, text: `${twins} ${s.q.twins.length > 1 ? "mean" : "means"} “${s.q.word.word}”.` };
    s.wait = TWINS.WAIT * 1.8;
    return "wrong";
  }
  s.circled.push(i);
  s.score = Math.min(TWINS.MAX_SCORE, s.score + TWINS.POINTS);
  if (s.circled.length < s.q.twins.length) return "twin";
  const speed = Math.round(TWINS.SPEED * Math.max(0, 1 - s.age / TWINS.SPEED_TIME));
  s.score = Math.min(TWINS.MAX_SCORE, s.score + speed);
  s.solved++;
  record(s.difficulty, true);
  s.note = { ok: true, text: speed ? `Quick! +${speed} bonus` : "Matched." };
  s.wait = TWINS.WAIT;
  s.cheer = true;
  return "done";
}
export type TwinEvent = "page" | "over";
export function stepTwins(s: TwinState, dt: number, rng: Rng): TwinEvent[] {
  const events: TwinEvent[] = [];
  if (s.outcome !== "editing") return events;
  if (s.cheer) {
    s.cheer = false;
    events.push("page");
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    s.q = deal(s, rng);
    s.recent = [...s.recent, s.q.word.id].slice(-Math.max(1, s.pool.length - 1));
    s.circled = [];
    s.crossed = null;
    s.note = null;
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
