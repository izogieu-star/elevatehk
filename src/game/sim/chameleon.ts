// Chameleon Crossing rules. Pure TypeScript: the scene only draws this state.
import type { Rng } from "./questions";
import { createDifficulty, int, record, shuffle, type Difficulty } from "./difficulty";
/** Every colour has a pattern twin, so no question depends on colour alone. */
export const COLOURS = [
  { name: "RED", pattern: "stripes" },
  { name: "BLUE", pattern: "dots" },
  { name: "GREEN", pattern: "zigzag" },
  { name: "PURPLE", pattern: "checks" },
] as const;
export type PatternName = (typeof COLOURS)[number]["pattern"];
export const CHAMELEON = {
  DURATION: 75,
  HOPS: 14,
  PENALTY: 4,
  HOP_TIME: 0.8,
  SINK_TIME: 0.9,
  POINTS: 10,
  LEVEL_POINTS: 2,
  ACROSS_BONUS: 50,
  SECOND_BONUS: 2,
  MAX_SCORE: 1000,
} as const;
export type Rule = "ink" | "word";
export type Pad = { word: number; ink: number };
export type Row = { rule: Rule; target: number; pads: Pad[]; answer: number };
export type ChameleonEvent = "across" | "midstream";
export type ChameleonState = {
  left: number;
  hops: number;
  row: Row;
  /** The row that was answered, kept while the hop plays. */
  last: { row: Row; choice: number; ok: boolean; total: number } | null;
  busy: number;
  sinceFlip: number;
  flips: number;
  difficulty: Difficulty;
  score: number;
  answered: number;
  outcome: "crossing" | "across" | "midstream";
};
/** Right hops between rule flips: fewer as the level rises. */
export function flipEvery(level: number) {
  return level <= 2 ? 5 : level <= 4 ? 3 : 2;
}
/** Four pads where exactly one matches the target under the rule; the others try to mislead. */
export function makeRow(rule: Rule, level: number, rng: Rng): Row {
  const n = COLOURS.length;
  const main = shuffle(rng, [0, 1, 2, 3]);
  const target = int(rng, 0, n - 1);
  const answer = main.indexOf(target);
  const lures = level >= 4 ? 2 : level >= 3 ? 1 : 0;
  const wrong = shuffle(
    rng,
    [0, 1, 2, 3].filter((i) => i !== answer),
  );
  const pads = main.map((value, i): Pad => {
    let other = int(rng, 0, n - 1);
    if (i === answer) {
      // From level 2 the right pad's other feature never agrees with it.
      if (level >= 2) while (other === target) other = int(rng, 0, n - 1);
    } else if (wrong.indexOf(i) < lures) other = target;
    return rule === "ink" ? { ink: value, word: other } : { word: value, ink: other };
  });
  return { rule, target, pads, answer };
}
export function createChameleon(rng: Rng): ChameleonState {
  const difficulty = createDifficulty();
  return {
    left: CHAMELEON.DURATION,
    hops: 0,
    row: makeRow("ink", difficulty.level, rng),
    last: null,
    busy: 0,
    sinceFlip: 0,
    flips: 0,
    difficulty,
    score: 0,
    answered: 0,
    outcome: "crossing",
  };
}
/** Tap a pad. Right: hop forward. Wrong: the pad sinks and time is lost. */
export function answerChameleon(
  s: ChameleonState,
  choice: number,
  rng: Rng,
): "hop" | "flip" | "sink" | null {
  if (s.outcome !== "crossing" || s.busy > 0 || !s.row.pads[choice]) return null;
  const ok = choice === s.row.answer;
  let rule = s.row.rule;
  let result: "hop" | "flip" | "sink" = ok ? "hop" : "sink";
  s.answered++;
  if (ok) {
    s.hops++;
    s.sinceFlip++;
    s.score = Math.min(
      CHAMELEON.MAX_SCORE,
      s.score + CHAMELEON.POINTS + s.difficulty.level * CHAMELEON.LEVEL_POINTS,
    );
    record(s.difficulty, true);
    if (s.sinceFlip >= flipEvery(s.difficulty.level) && s.hops < CHAMELEON.HOPS) {
      rule = rule === "ink" ? "word" : "ink";
      s.sinceFlip = 0;
      s.flips++;
      result = "flip";
    }
  } else {
    record(s.difficulty, false);
    s.left = Math.max(0, s.left - CHAMELEON.PENALTY);
  }
  const total = ok ? CHAMELEON.HOP_TIME : CHAMELEON.SINK_TIME;
  s.last = { row: s.row, choice, ok, total };
  s.busy = total;
  s.row = makeRow(rule, s.difficulty.level, rng);
  return result;
}
export function stepChameleon(s: ChameleonState, dt: number) {
  const events: ChameleonEvent[] = [];
  if (s.outcome !== "crossing") return events;
  s.left = Math.max(0, s.left - dt);
  s.busy = Math.max(0, s.busy - dt);
  if (s.hops >= CHAMELEON.HOPS) {
    if (s.busy <= 0) {
      s.outcome = "across";
      s.score = Math.min(
        CHAMELEON.MAX_SCORE,
        s.score + CHAMELEON.ACROSS_BONUS + Math.floor(s.left) * CHAMELEON.SECOND_BONUS,
      );
      events.push("across");
    }
  } else if (s.left <= 0) {
    s.outcome = "midstream";
    events.push("midstream");
  }
  return events;
}
