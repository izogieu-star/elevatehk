// Shared step-up / ease-off rule for the mission games. Pure TypeScript.
export const LEVEL = { MIN: 1, MAX: 5, START: 2, UP_AFTER: 3, DOWN_AFTER: 2 } as const;
export type Difficulty = {
  level: number;
  /** Highest level reached this round: saved as the mission stage. */
  top: number;
  rightRun: number;
  wrongRun: number;
  /** Current and best unbroken run of right answers. */
  run: number;
  bestRun: number;
};
export function createDifficulty(): Difficulty {
  return { level: LEVEL.START, top: LEVEL.START, rightRun: 0, wrongRun: 0, run: 0, bestRun: 0 };
}
/** Three right in a row steps up; two wrong in a row eases off. */
export function record(d: Difficulty, correct: boolean): "up" | "down" | null {
  if (correct) {
    d.wrongRun = 0;
    d.rightRun++;
    d.run++;
    d.bestRun = Math.max(d.bestRun, d.run);
    if (d.rightRun >= LEVEL.UP_AFTER) {
      d.rightRun = 0;
      if (d.level < LEVEL.MAX) {
        d.level++;
        d.top = Math.max(d.top, d.level);
        return "up";
      }
    }
    return null;
  }
  d.rightRun = 0;
  d.run = 0;
  d.wrongRun++;
  if (d.wrongRun >= LEVEL.DOWN_AFTER) {
    d.wrongRun = 0;
    if (d.level > LEVEL.MIN) {
      d.level--;
      return "down";
    }
  }
  return null;
}
export const int = (rng: () => number, min: number, max: number) =>
  min + Math.floor(rng() * (max - min + 1));
export function pick<T>(rng: () => number, from: readonly T[]): T {
  const value = from[Math.floor(rng() * from.length)];
  if (value === undefined) throw new Error("Nothing to pick from.");
  return value;
}
export function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}
