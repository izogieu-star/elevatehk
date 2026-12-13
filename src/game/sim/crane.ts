// Cargo Crane rules. Pure TypeScript: the scene only draws this state.
import type { Rng } from "./questions";
import { createDifficulty, int, pick, record, shuffle, type Difficulty } from "./difficulty";
export const CRANE = {
  DURATION: 75,
  SLOTS: 8,
  PENALTY: 5,
  LOAD_TIME: 1.4,
  DROP_TIME: 1.1,
  POINTS: 10,
  LEVEL_POINTS: 2,
  FULL_BONUS: 50,
  SECOND_BONUS: 2,
  MAX_SCORE: 1000,
} as const;
export type Problem = { text: string; answer: number; options: number[]; sunk: boolean[] };
export type CraneEvent = "loaded" | "full" | "sailed";
export type CraneState = {
  left: number;
  loaded: number;
  problem: Problem;
  difficulty: Difficulty;
  score: number;
  /** The crane move in progress; answers wait until it finishes. */
  swing: { kind: "load" | "drop"; choice: number; t: number; total: number } | null;
  answered: number;
  outcome: "loading" | "full" | "part";
};
function sum(level: number, rng: Rng): { text: string; answer: number } {
  if (level <= 1) {
    if (rng() < 0.5) {
      const a = int(rng, 12, 69);
      const b = int(rng, 11, 49);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    const a = int(rng, 40, 99);
    const b = int(rng, 11, a - 5);
    return { text: `${a} − ${b}`, answer: a - b };
  }
  if (level === 2) {
    const b = int(rng, 3, 9);
    if (rng() < 0.5) {
      const a = int(rng, 6, 14);
      return { text: `${a} × ${b}`, answer: a * b };
    }
    const q = int(rng, 6, 15);
    return { text: `${q * b} ÷ ${b}`, answer: q };
  }
  if (level === 3) {
    const kind = int(rng, 0, 3);
    const a = int(rng, 4, 12);
    const b = int(rng, 3, 9);
    const c = int(rng, 5, 30);
    if (kind === 0) return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
    if (kind === 1) {
      const less = Math.min(c, (a + 3) * b - 1);
      return { text: `${a + 3} × ${b} − ${less}`, answer: (a + 3) * b - less };
    }
    if (kind === 2) {
      const m = int(rng, 2, 6);
      return { text: `(${a} + ${b}) × ${m}`, answer: (a + b) * m };
    }
    return { text: `${a * b} ÷ ${b} + ${c}`, answer: a + c };
  }
  if (level === 4) {
    if (rng() < 0.6) {
      const p = pick(rng, [10, 20, 25, 50, 75]);
      const n = 20 * int(rng, 2, 20);
      return { text: `${p}% of ${n}`, answer: (p * n) / 100 };
    }
    const a = int(rng, 6, 12);
    const b = int(rng, 4, 9);
    const c = int(rng, 3, 8);
    const d = int(rng, 2, 6);
    return { text: `${a} × ${b} + ${c} × ${d}`, answer: a * b + c * d };
  }
  const kind = int(rng, 0, 2);
  if (kind === 0) {
    const p = pick(rng, [5, 15, 30, 40, 60]);
    const n = 20 * int(rng, 3, 25);
    return { text: `${p}% of ${n}`, answer: (p * n) / 100 };
  }
  if (kind === 1) {
    const p = pick(rng, [10, 15, 20, 25]);
    const n = 20 * int(rng, 3, 15);
    return { text: `${n} + ${p}%`, answer: n + (p * n) / 100 };
  }
  const a = int(rng, 11, 19);
  const b = int(rng, 12, 60);
  return { text: `${a} × ${a} − ${b}`, answer: a * a - b };
}
/** One sum with four crates: exactly one carries the right answer. */
export function makeProblem(level: number, rng: Rng, avoid?: string): Problem {
  let made = sum(level, rng);
  for (let i = 0; i < 5 && made.text === avoid; i++) made = sum(level, rng);
  const { text, answer } = made;
  const near = [1, -1, 2, -2, 10, -10, 5, -5, 11, -9, 20, -20]
    .map((d) => answer + d)
    .filter((n) => n >= 0);
  const wrong = shuffle(rng, [...new Set(near)]).slice(0, 3);
  return {
    text,
    answer,
    options: shuffle(rng, [answer, ...wrong]),
    sunk: [false, false, false, false],
  };
}
export function createCrane(rng: Rng): CraneState {
  const difficulty = createDifficulty();
  return {
    left: CRANE.DURATION,
    loaded: 0,
    problem: makeProblem(difficulty.level, rng),
    difficulty,
    score: 0,
    swing: null,
    answered: 0,
    outcome: "loading",
  };
}
/** Pick a crate. The right one starts a load; a wrong one drops in the water and costs time. */
export function answerCrane(s: CraneState, choice: number): "load" | "drop" | null {
  if (s.outcome !== "loading" || s.swing) return null;
  const value = s.problem.options[choice];
  if (value === undefined || s.problem.sunk[choice]) return null;
  s.answered++;
  if (value === s.problem.answer) {
    s.score = Math.min(
      CRANE.MAX_SCORE,
      s.score + CRANE.POINTS + s.difficulty.level * CRANE.LEVEL_POINTS,
    );
    record(s.difficulty, true);
    s.swing = { kind: "load", choice, t: 0, total: CRANE.LOAD_TIME };
    return "load";
  }
  record(s.difficulty, false);
  s.left = Math.max(0, s.left - CRANE.PENALTY);
  s.swing = { kind: "drop", choice, t: 0, total: CRANE.DROP_TIME };
  return "drop";
}
function finishSwing(s: CraneState, rng: Rng, events: CraneEvent[]) {
  const swing = s.swing;
  if (!swing) return;
  s.swing = null;
  if (swing.kind === "drop") {
    s.problem.sunk[swing.choice] = true;
    return;
  }
  s.loaded++;
  events.push("loaded");
  if (s.loaded >= CRANE.SLOTS) {
    s.outcome = "full";
    s.score = Math.min(
      CRANE.MAX_SCORE,
      s.score + CRANE.FULL_BONUS + Math.floor(s.left) * CRANE.SECOND_BONUS,
    );
    events.push("full");
  } else s.problem = makeProblem(s.difficulty.level, rng, s.problem.text);
}
export function stepCrane(s: CraneState, dt: number, rng: Rng) {
  const events: CraneEvent[] = [];
  if (s.outcome !== "loading") return events;
  s.left = Math.max(0, s.left - dt);
  if (s.swing) {
    s.swing.t += dt;
    // A crate already on the hook when the tide turns still makes it aboard.
    if (s.swing.t >= s.swing.total || s.left <= 0) finishSwing(s, rng, events);
  }
  if (s.outcome === "loading" && s.left <= 0) {
    s.outcome = "part";
    events.push("sailed");
  }
  return events;
}
