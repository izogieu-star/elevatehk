// Root Finder rules: first choose what a word root means, then use the roots just met to fill
// the gap in a longer word. Pure TypeScript.
import { createDifficulty, record, shuffle, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";
import { ROOT_BANK, type Root } from "./roots-bank";
export const ROOTS = {
  DURATION: 90,
  GOAL: 8,
  POINTS: 100,
  /** A right answer after a wrong try earns this instead. */
  RETRY_POINTS: 30,
  /** Extra points for a quick first answer, fading to nothing over SPEED_TIME seconds. */
  SPEED: 100,
  SPEED_TIME: 10,
  /** Roots met as meaning questions before the same roots are used to build words. */
  BATCH: 3,
  WAIT: 0.9,
  MAX_SCORE: 20000,
} as const;
export type RootQuestion = {
  kind: "meaning" | "build";
  root: Root;
  options: string[];
  answer: number;
};
export type RootState = {
  left: number;
  q: RootQuestion;
  /** Questions waiting in this batch, and wrong options already ruled out. */
  queue: { kind: RootQuestion["kind"]; root: Root }[];
  out: number[];
  age: number;
  trial: number;
  solved: number;
  score: number;
  gained: number;
  wait: number;
  seen: string[];
  difficulty: Difficulty;
  cheer: boolean;
  outcome: "digging" | "ended";
};
/** How many choices a level offers. */
export const rootChoices = (level: number, kind: RootQuestion["kind"]) =>
  kind === "meaning" ? ([2, 4, 5, 6, 7][level - 1] ?? 7) : ([3, 4, 6, 7, 8][level - 1] ?? 8);
export function makeRootQuestion(
  kind: RootQuestion["kind"],
  root: Root,
  level: number,
  rng: Rng,
): RootQuestion {
  const text = (r: Root) => (kind === "meaning" ? r.meaning : r.root);
  // Nearby levels first, so the wrong choices are roots the learner may also have met.
  const others = shuffle(
    rng,
    ROOT_BANK.filter((r) => r.root !== root.root),
  ).sort((a, b) => Math.abs(a.level - root.level) - Math.abs(b.level - root.level));
  const wrong = others.slice(0, rootChoices(level, kind) - 1).map(text);
  const options = [text(root), ...wrong].sort((a, b) => a.localeCompare(b));
  return { kind, root, options, answer: options.indexOf(text(root)) };
}
function batch(s: Pick<RootState, "seen" | "difficulty">, rng: Rng) {
  const fresh = ROOT_BANK.filter((r) => !s.seen.includes(r.root));
  const from = shuffle(rng, fresh.length >= ROOTS.BATCH ? fresh : ROOT_BANK).sort(
    (a, b) => Math.abs(a.level - s.difficulty.level) - Math.abs(b.level - s.difficulty.level),
  );
  const roots = from.slice(0, ROOTS.BATCH);
  return [
    ...roots.map((root) => ({ kind: "meaning" as const, root })),
    ...shuffle(rng, roots).map((root) => ({ kind: "build" as const, root })),
  ];
}
function pull(s: Pick<RootState, "seen" | "difficulty" | "queue">, rng: Rng) {
  if (!s.queue.length) {
    s.queue = batch(s, rng);
    for (const item of s.queue) if (!s.seen.includes(item.root.root)) s.seen.push(item.root.root);
  }
  const next = s.queue.shift()!;
  return makeRootQuestion(next.kind, next.root, s.difficulty.level, rng);
}
export function createRoots(rng: Rng): RootState {
  const base = { seen: [] as string[], difficulty: createDifficulty(), queue: [] as RootState["queue"] };
  const q = pull(base, rng);
  return {
    ...base,
    q,
    left: ROOTS.DURATION,
    out: [],
    age: 0,
    trial: 1,
    solved: 0,
    score: 0,
    gained: 0,
    wait: 0,
    cheer: false,
    outcome: "digging",
  };
}
/** Whether a quick answer still earns extra points. */
export const speedLeft = (s: RootState) =>
  s.out.length ? 0 : Math.round(ROOTS.SPEED * Math.max(0, 1 - s.age / ROOTS.SPEED_TIME));
/** Choose option `i`. A wrong choice is ruled out and the question stays up for another try. */
export function chooseRoot(s: RootState, i: number): boolean | null {
  if (s.outcome !== "digging" || s.wait > 0 || s.q.options[i] === undefined || s.out.includes(i))
    return null;
  if (i !== s.q.answer) {
    if (!s.out.length) record(s.difficulty, false);
    s.out.push(i);
    return false;
  }
  const first = s.out.length === 0;
  if (first) record(s.difficulty, true);
  s.gained = first ? ROOTS.POINTS + speedLeft(s) : ROOTS.RETRY_POINTS;
  s.score = Math.min(ROOTS.MAX_SCORE, s.score + s.gained);
  s.solved++;
  s.wait = ROOTS.WAIT;
  s.cheer = true;
  return true;
}
export type RootEvent = "found" | "over";
export function stepRoots(s: RootState, dt: number, rng: Rng): RootEvent[] {
  const events: RootEvent[] = [];
  if (s.outcome !== "digging") return events;
  if (s.cheer) {
    s.cheer = false;
    events.push("found");
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    s.q = pull(s, rng);
    s.out = [];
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
