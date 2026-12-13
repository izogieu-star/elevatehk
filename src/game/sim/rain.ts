// Rain Garden rules. Pure TypeScript: the scene only draws this state.
import type { Rng } from "./questions";
import { createDifficulty, int, pick, record, type Difficulty } from "./difficulty";
export const RAIN = {
  DURATION: 75,
  /** Solved drops needed for the whole garden to bloom. */
  FLOWERS: 14,
  POTS: 3,
  MAX_DROPS: 4,
  /** Every nth drop is golden: solving it bursts every drop in the sky. */
  GOLDEN_EVERY: 7,
  /** A wrong answer makes every drop lurch down by this much of the fall. */
  LURCH: 0.08,
  POINTS: 10,
  LEVEL_POINTS: 2,
  BLOOM_BONUS: 50,
  POT_BONUS: 20,
  MAX_SCORE: 1000,
  BURST_TIME: 0.5,
  LANES: 5,
} as const;
export type Drop = {
  id: number;
  text: string;
  answer: number;
  /** 0 at the top of the sky, 1 on the ground. */
  fall: number;
  lane: number;
  golden: boolean;
};
export type Burst = { id: number; lane: number; fall: number; age: number; solved: boolean };
export type RainEvent = "crack" | "bloom" | "cracked" | "dusk";
export type RainState = {
  left: number;
  drops: Drop[];
  bursts: Burst[];
  typed: string;
  flowers: number;
  pots: number;
  spawnIn: number;
  made: number;
  difficulty: Difficulty;
  score: number;
  outcome: "raining" | "bloom" | "cracked" | "dusk";
};
/** Seconds a drop takes to reach the ground. */
export function fallTime(level: number) {
  return 11.5 - level * 1.3;
}
export function spawnGap(level: number) {
  return 3.4 - level * 0.35;
}
/** One sum with a whole, non-negative answer. Higher levels bring bigger numbers and two steps. */
export function makeSum(level: number, rng: Rng): { text: string; answer: number } {
  const kind = int(rng, 0, 3);
  if (level <= 1) {
    const a = int(rng, 2, 12);
    const b = int(rng, 2, 9);
    return kind < 2
      ? { text: `${a} + ${b}`, answer: a + b }
      : { text: `${a + b} − ${b}`, answer: a };
  }
  if (level === 2) {
    if (kind === 0) {
      const a = int(rng, 11, 49);
      const b = int(rng, 6, 39);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    if (kind === 1) {
      const a = int(rng, 6, 30);
      const b = int(rng, 11, 45);
      return { text: `${a + b} − ${a}`, answer: b };
    }
    const a = int(rng, 3, 9);
    const b = int(rng, 3, 9);
    return { text: `${a} × ${b}`, answer: a * b };
  }
  if (level === 3) {
    const a = int(rng, 4, 12);
    const b = int(rng, 6, 12);
    if (kind === 0) return { text: `${a} × ${b}`, answer: a * b };
    if (kind === 1) return { text: `${a * b} ÷ ${a}`, answer: b };
    const c = int(rng, 25, 90);
    const d = int(rng, 14, 68);
    return kind === 2
      ? { text: `${c} + ${d}`, answer: c + d }
      : { text: `${c + d} − ${d}`, answer: c };
  }
  if (level === 4) {
    const a = int(rng, 3, 9);
    const b = int(rng, 4, 9);
    const c = int(rng, 5, 20);
    if (kind === 0) return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
    if (kind === 1)
      return { text: `${a} × ${b} − ${Math.min(c, a * b)}`, answer: a * b - Math.min(c, a * b) };
    if (kind === 2) return { text: `${a * b * 2} ÷ ${a}`, answer: b * 2 };
    const half = pick(rng, [10, 20, 25, 50] as const);
    const of = pick(rng, [40, 60, 80, 120, 200] as const);
    return { text: `${half}% of ${of}`, answer: (half * of) / 100 };
  }
  const a = int(rng, 6, 12);
  const b = int(rng, 6, 12);
  const c = int(rng, 11, 40);
  if (kind === 0) return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
  if (kind === 1) {
    const m = int(rng, 2, 4);
    return { text: `(${c} + ${a}) × ${m}`, answer: (c + a) * m };
  }
  if (kind === 2) {
    const pct = pick(rng, [15, 30, 40, 75] as const);
    const of = pick(rng, [20, 40, 60, 80, 200] as const);
    return { text: `${pct}% of ${of}`, answer: (pct * of) / 100 };
  }
  return { text: `${a * b} ÷ ${a} + ${c}`, answer: b + c };
}
function spawn(s: RainState, rng: Rng) {
  let sum = makeSum(s.difficulty.level, rng);
  // No two drops in the sky share an answer, so a typed number always means one drop.
  for (let i = 0; i < 20 && s.drops.some((d) => d.answer === sum.answer); i++)
    sum = makeSum(s.difficulty.level, rng);
  if (s.drops.some((d) => d.answer === sum.answer)) return;
  const free = Array.from({ length: RAIN.LANES }, (_, i) => i).filter(
    (lane) => !s.drops.some((d) => d.lane === lane && d.fall < 0.3),
  );
  if (!free.length) return;
  s.made++;
  s.drops.push({
    id: s.made,
    ...sum,
    fall: 0,
    lane: pick(rng, free),
    golden: s.made % RAIN.GOLDEN_EVERY === 0,
  });
}
export function createRain(rng: Rng): RainState {
  const s: RainState = {
    left: RAIN.DURATION,
    drops: [],
    bursts: [],
    typed: "",
    flowers: 0,
    pots: RAIN.POTS,
    spawnIn: 0,
    made: 0,
    difficulty: createDifficulty(),
    score: 0,
    outcome: "raining",
  };
  spawn(s, rng);
  s.spawnIn = spawnGap(s.difficulty.level);
  return s;
}
function solve(s: RainState, drop: Drop) {
  s.drops = s.drops.filter((d) => d !== drop);
  s.bursts.push({ id: drop.id, lane: drop.lane, fall: drop.fall, age: 0, solved: true });
  s.flowers = Math.min(RAIN.FLOWERS, s.flowers + 1);
  s.score = Math.min(
    RAIN.MAX_SCORE,
    s.score + RAIN.POINTS + s.difficulty.level * RAIN.LEVEL_POINTS,
  );
}
/** Type a digit, or "back" to rub one out. The drop pops the moment its answer is complete. */
export function typeRain(s: RainState, key: string): "pop" | "golden" | "wrong" | "typing" | null {
  if (s.outcome !== "raining") return null;
  if (key === "back") {
    s.typed = s.typed.slice(0, -1);
    return "typing";
  }
  if (!/^\d$/.test(key) || !s.drops.length) return null;
  s.typed += key;
  const hit = s.drops.find((d) => String(d.answer) === s.typed);
  if (hit) {
    s.typed = "";
    record(s.difficulty, true);
    if (hit.golden) {
      for (const d of [...s.drops]) solve(s, d);
      return "golden";
    }
    solve(s, hit);
    return "pop";
  }
  // Still the start of some answer: keep typing.
  if (s.drops.some((d) => String(d.answer).startsWith(s.typed))) return "typing";
  s.typed = "";
  record(s.difficulty, false);
  for (const d of s.drops) d.fall = Math.min(0.999, d.fall + RAIN.LURCH);
  return "wrong";
}
export function stepRain(s: RainState, dt: number, rng: Rng) {
  const events: RainEvent[] = [];
  if (s.outcome !== "raining") return events;
  s.left = Math.max(0, s.left - dt);
  for (const b of s.bursts) b.age += dt;
  s.bursts = s.bursts.filter((b) => b.age < RAIN.BURST_TIME);
  if (s.flowers >= RAIN.FLOWERS) {
    s.outcome = "bloom";
    s.score = Math.min(RAIN.MAX_SCORE, s.score + RAIN.BLOOM_BONUS + s.pots * RAIN.POT_BONUS);
    events.push("bloom");
    return events;
  }
  const speed = dt / fallTime(s.difficulty.level);
  for (const d of [...s.drops]) {
    d.fall += speed;
    if (d.fall < 1) continue;
    s.drops = s.drops.filter((x) => x !== d);
    s.bursts.push({ id: d.id, lane: d.lane, fall: 1, age: 0, solved: false });
    if (String(d.answer).startsWith(s.typed)) s.typed = "";
    s.pots--;
    record(s.difficulty, false);
    events.push("crack");
  }
  if (s.pots <= 0) {
    s.outcome = "cracked";
    events.push("cracked");
    return events;
  }
  if (s.left <= 0) {
    s.outcome = "dusk";
    events.push("dusk");
    return events;
  }
  s.spawnIn -= dt;
  if ((s.spawnIn <= 0 || !s.drops.length) && s.drops.length < RAIN.MAX_DROPS) {
    spawn(s, rng);
    s.spawnIn = spawnGap(s.difficulty.level);
  }
  return events;
}
