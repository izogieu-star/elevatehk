// Tram Junction rules. Pure TypeScript: the scene only draws this state.
// Two tram lines cross. Each of the four approaches has a gate; trams wait at a closed gate.
import type { Rng } from "./questions";
import { createDifficulty, pick, record, type Difficulty } from "./difficulty";
export const TRAM = {
  DURATION: 80,
  /** Trams that must get through for the mission to succeed. */
  GOAL: 18,
  CHANCES: 3,
  START: 8.5,
  EXIT: -8.5,
  /** Where a tram waits at a closed gate (distance of its middle from the crossing). */
  STOP: 2.9,
  /** Space kept between trams queuing on one approach. */
  GAP: 2.3,
  /** A tram is on the crossing while its middle is this close to the centre. */
  BOX: 1.5,
  MAX_ACTIVE: 7,
  MAX_QUEUE: 3,
  POINTS: 10,
  LEVEL_POINTS: 2,
  CLEAR_BONUS: 50,
  CHANCE_BONUS: 25,
  SECOND_BONUS: 2,
  MAX_SCORE: 1000,
  BUMP_TIME: 0.9,
} as const;
/** Approaches in order: north, east, south, west. North and south share one line. */
export const APPROACHES = ["North", "East", "South", "West"] as const;
export type Tram = {
  id: number;
  from: number;
  /** Distance of the tram's middle from the crossing: positive while approaching. */
  d: number;
  route: number;
  through: boolean;
};
export type TramEvent = "through" | "bump" | "cleared" | "closed" | "late";
export type TramState = {
  left: number;
  trams: Tram[];
  /** true = open. The signals failed open, so every gate starts open. */
  gates: boolean[];
  through: number;
  chances: number;
  spawnIn: number;
  made: number;
  bump: number;
  difficulty: Difficulty;
  score: number;
  outcome: "running" | "cleared" | "closed" | "late";
};
export function tramSpeed(level: number) {
  return 2.5 + level * 0.3;
}
export function spawnGap(level: number) {
  return 3.1 - level * 0.33;
}
export function rivalChance(level: number) {
  return 0.45 + level * 0.07;
}
const line = (from: number) => from % 2;
export function createTram(): TramState {
  return {
    left: TRAM.DURATION,
    trams: [],
    gates: [true, true, true, true],
    through: 0,
    chances: TRAM.CHANCES,
    spawnIn: 0.6,
    made: 0,
    bump: 0,
    difficulty: createDifficulty(),
    score: 0,
    outcome: "running",
  };
}
/** Open or close one approach's gate. Trams already past the gate keep going. */
export function toggleGate(s: TramState, approach: number) {
  if (s.outcome !== "running" || s.gates[approach] === undefined) return null;
  s.gates[approach] = !s.gates[approach];
  return s.gates[approach] ? "open" : "shut";
}
function spawn(s: TramState, rng: Rng) {
  if (s.trams.length >= TRAM.MAX_ACTIVE) return;
  const free = [0, 1, 2, 3].filter((a) => {
    const here = s.trams.filter((t) => t.from === a && !t.through);
    return here.length < TRAM.MAX_QUEUE && here.every((t) => t.d < TRAM.START - TRAM.GAP);
  });
  if (!free.length) return;
  const from = pick(rng, free);
  const add = (approach: number, d: number) => {
    s.made++;
    s.trams.push({
      id: s.made,
      from: approach,
      d,
      route: 1 + Math.floor(rng() * 9),
      through: false,
    });
  };
  add(from, TRAM.START);
  // Often a second tram sets off on the crossing line, timed to meet the first in the middle.
  const rivals = free.filter((a) => line(a) !== line(from));
  if (rivals.length && s.trams.length < TRAM.MAX_ACTIVE && rng() < rivalChance(s.difficulty.level))
    add(pick(rng, rivals), TRAM.START + rng() * 0.9);
}
export function stepTram(s: TramState, dt: number, rng: Rng) {
  const events: TramEvent[] = [];
  if (s.outcome !== "running") return events;
  s.left = Math.max(0, s.left - dt);
  s.bump = Math.max(0, s.bump - dt);
  const move = tramSpeed(s.difficulty.level) * dt;
  for (let a = 0; a < 4; a++) {
    const queue = s.trams.filter((t) => t.from === a).sort((x, y) => x.d - y.d);
    let ahead: Tram | null = null;
    for (const t of queue) {
      let next = t.d - move;
      if (!s.gates[a] && t.d >= TRAM.STOP) next = Math.max(next, TRAM.STOP);
      if (ahead) next = Math.max(next, ahead.d + TRAM.GAP);
      t.d = Math.min(t.d, next);
      ahead = t;
    }
  }
  // Two trams from crossing lines on the crossing together bump, and both go back to the depot.
  const inBox = s.trams.filter((t) => Math.abs(t.d) < TRAM.BOX);
  const a = inBox.find((t) => line(t.from) === 0);
  const b = inBox.find((t) => line(t.from) === 1);
  if (a && b) {
    s.trams = s.trams.filter((t) => t !== a && t !== b);
    s.chances--;
    s.bump = TRAM.BUMP_TIME;
    record(s.difficulty, false);
    events.push("bump");
  }
  for (const t of s.trams) {
    if (t.through || t.d > -TRAM.BOX) continue;
    t.through = true;
    s.through++;
    s.score = Math.min(
      TRAM.MAX_SCORE,
      s.score + TRAM.POINTS + s.difficulty.level * TRAM.LEVEL_POINTS,
    );
    record(s.difficulty, true);
    events.push("through");
  }
  s.trams = s.trams.filter((t) => t.d > TRAM.EXIT);
  if (s.chances <= 0) {
    s.outcome = "closed";
    events.push("closed");
  } else if (s.through >= TRAM.GOAL) {
    s.outcome = "cleared";
    s.score = Math.min(
      TRAM.MAX_SCORE,
      s.score +
        TRAM.CLEAR_BONUS +
        s.chances * TRAM.CHANCE_BONUS +
        Math.floor(s.left) * TRAM.SECOND_BONUS,
    );
    events.push("cleared");
  } else if (s.left <= 0) {
    s.outcome = "late";
    events.push("late");
  } else {
    s.spawnIn -= dt;
    if (s.spawnIn <= 0) {
      spawn(s, rng);
      s.spawnIn = spawnGap(s.difficulty.level);
    }
  }
  return events;
}
