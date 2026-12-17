// Word Gem Runner rules. Pure TypeScript: the scene only draws this state.
import { makeQuestion, type Asked, type Question, type QuizWord, type Rng } from "./questions";
export const RUNNER = {
  DURATION: 60,
  LANES: 3,
  FIRST_GATE: 46,
  GATE_GAP: 46,
  BASE_SPEED: 9,
  MAX_SPEED: 13,
  SPEED_PER_STREAK: 0.5,
  LANE_RATE: 11,
  GEM: 10,
  STREAK_BONUS: 2,
  MAX_STREAK_BONUS: 5,
  MAX_SCORE: 1000,
} as const;
/** Easier settings for Primary learners: a slower run with wider spacing. */
export const RUNNER_GENTLE = { DURATION: 75, BASE_SPEED: 7, MAX_SPEED: 10, GATE_GAP: 58 } as const;
export type Gate = Question & { z: number; picked: number | null };
export type RunnerEvent = "gem" | "miss" | "over";
export type RunnerState = {
  left: number;
  z: number;
  lane: number;
  x: number;
  speed: number;
  score: number;
  streak: number;
  correct: number;
  answered: number;
  /** Every question answered this round, for the word memory. */
  log: Asked[];
  gates: Gate[];
  /** Primary pool: slower, longer and with wider gate spacing. */
  gentle: boolean;
  over: boolean;
};
function addGate(s: RunnerState, words: readonly QuizWord[], rng: Rng) {
  const last = s.gates[s.gates.length - 1];
  const gap = s.gentle ? RUNNER_GENTLE.GATE_GAP : RUNNER.GATE_GAP;
  const z = last ? last.z + gap : s.z + RUNNER.FIRST_GATE;
  const avoid = last ? last.options[last.answer] : undefined;
  // One word per lane: a fourth word would have no gem to stand on.
  s.gates.push({ ...makeQuestion(words, rng, avoid, RUNNER.LANES), z, picked: null });
}
export function createRunner(words: readonly QuizWord[], rng: Rng, gentle = false): RunnerState {
  const s: RunnerState = {
    left: gentle ? RUNNER_GENTLE.DURATION : RUNNER.DURATION,
    z: 0,
    lane: 1,
    x: 1,
    speed: gentle ? RUNNER_GENTLE.BASE_SPEED : RUNNER.BASE_SPEED,
    score: 0,
    streak: 0,
    correct: 0,
    answered: 0,
    log: [],
    gates: [],
    gentle,
    over: false,
  };
  while (s.gates.length < 3) addGate(s, words, rng);
  return s;
}
export function steer(s: RunnerState, dir: -1 | 1) {
  if (!s.over) s.lane = Math.max(0, Math.min(RUNNER.LANES - 1, s.lane + dir));
}
/** The gate the runner is heading for: its meaning is the one on screen. */
export function currentGate(s: RunnerState) {
  return s.gates.find((g) => g.picked === null);
}
export function stepRunner(s: RunnerState, dt: number, words: readonly QuizWord[], rng: Rng) {
  const events: RunnerEvent[] = [];
  if (s.over) return events;
  s.left = Math.max(0, s.left - dt);
  const top = s.gentle ? RUNNER_GENTLE.MAX_SPEED : RUNNER.MAX_SPEED;
  s.speed = Math.min(top, (s.gentle ? RUNNER_GENTLE.BASE_SPEED : RUNNER.BASE_SPEED) + s.streak * RUNNER.SPEED_PER_STREAK);
  s.z += s.speed * dt;
  s.x += (s.lane - s.x) * (1 - Math.exp(-RUNNER.LANE_RATE * dt));
  for (const gate of s.gates) {
    if (gate.picked !== null || s.z < gate.z) continue;
    gate.picked = s.lane;
    s.answered++;
    s.log.push({ word: gate.options[gate.answer] ?? "", ok: s.lane === gate.answer });
    if (s.lane === gate.answer) {
      const bonus = Math.min(s.streak, RUNNER.MAX_STREAK_BONUS) * RUNNER.STREAK_BONUS;
      s.score = Math.min(RUNNER.MAX_SCORE, s.score + RUNNER.GEM + bonus);
      s.streak++;
      s.correct++;
      events.push("gem");
    } else {
      s.streak = 0;
      events.push("miss");
    }
  }
  s.gates = s.gates.filter((g) => g.z > s.z - 12);
  while (s.gates.length < 3) addGate(s, words, rng);
  if (s.left <= 0) {
    s.over = true;
    events.push("over");
  }
  return events;
}
