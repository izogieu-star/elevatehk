// Word Scale rules: three words are dealt in a jumbled column; put them in order from least
// (top) to most (bottom), then submit. Pure TypeScript.
import { createDifficulty, pick, record, shuffle, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";
import { SCALE_SETS, type ScaleSet } from "./scale-bank";
export const SCALE = {
  DURATION: 90,
  GOAL: 6,
  POINTS: 200,
  /** Extra points for a quick answer, fading to nothing over SPEED_TIME seconds. */
  SPEED: 100,
  SPEED_TIME: 12,
  /** How long the checked answer stays up, with its meanings; the clock waits. */
  REVIEW: 3.2,
  MAX_SCORE: 20000,
} as const;
export type ScaleState = {
  left: number;
  set: ScaleSet;
  /** The column as shown, top to bottom: each entry is a word's place in the right order. */
  order: number[];
  /** Null while arranging; then whether the submitted order was right. */
  checked: boolean | null;
  review: number;
  age: number;
  trial: number;
  solved: number;
  score: number;
  gained: number;
  seen: string[];
  difficulty: Difficulty;
  cheer: boolean;
  outcome: "sorting" | "ended";
};
function deal(s: Pick<ScaleState, "seen" | "difficulty">, rng: Rng) {
  const fresh = SCALE_SETS.filter((x) => !s.seen.includes(x.id));
  const from = fresh.length ? fresh : SCALE_SETS;
  const gap = Math.min(...from.map((x) => Math.abs(x.level - s.difficulty.level)));
  const set = pick(
    rng,
    from.filter((x) => Math.abs(x.level - s.difficulty.level) === gap),
  );
  const sorted = set.words.map((_, i) => i);
  let order = shuffle(rng, sorted);
  for (let i = 0; i < 6 && order.every((v, at) => v === at); i++) order = shuffle(rng, sorted);
  if (order.every((v, at) => v === at)) order.reverse();
  return { set, order };
}
export function createScale(rng: Rng): ScaleState {
  const base = { seen: [] as string[], difficulty: createDifficulty() };
  const first = deal(base, rng);
  return {
    ...base,
    ...first,
    seen: [first.set.id],
    left: SCALE.DURATION,
    checked: null,
    review: 0,
    age: 0,
    trial: 1,
    solved: 0,
    score: 0,
    gained: 0,
    cheer: false,
    outcome: "sorting",
  };
}
const open = (s: ScaleState) => s.outcome === "sorting" && s.checked === null;
/** Move the card at row `from` to row `to`; the cards between shift along. */
export function moveCard(s: ScaleState, from: number, to: number) {
  if (!open(s) || from === to || s.order[from] === undefined || s.order[to] === undefined)
    return false;
  const [card] = s.order.splice(from, 1);
  s.order.splice(to, 0, card!);
  return true;
}
export function submitScale(s: ScaleState): boolean | null {
  if (!open(s)) return null;
  const right = s.order.every((v, at) => v === at);
  s.checked = right;
  s.review = SCALE.REVIEW;
  record(s.difficulty, right);
  s.gained = 0;
  if (right) {
    s.gained =
      SCALE.POINTS + Math.round(SCALE.SPEED * Math.max(0, 1 - s.age / SCALE.SPEED_TIME));
    s.score = Math.min(SCALE.MAX_SCORE, s.score + s.gained);
    s.solved++;
    s.cheer = true;
  }
  return right;
}
/** Leave the checked answer early. */
export function nextScale(s: ScaleState) {
  if (s.outcome !== "sorting" || s.checked === null) return false;
  s.review = 0;
  return true;
}
export type ScaleEvent = "sorted" | "over";
export function stepScale(s: ScaleState, dt: number, rng: Rng): ScaleEvent[] {
  const events: ScaleEvent[] = [];
  if (s.outcome !== "sorting") return events;
  if (s.cheer) {
    s.cheer = false;
    events.push("sorted");
  }
  if (s.checked !== null) {
    s.review -= dt;
    if (s.review > 0) return events;
    const next = deal(s, rng);
    s.set = next.set;
    s.order = next.order;
    s.seen.push(next.set.id);
    s.checked = null;
    s.age = 0;
    s.trial++;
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
