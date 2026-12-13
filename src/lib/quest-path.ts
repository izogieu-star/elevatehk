// The staircase: one stone per step, climbed in order. Pure data and maths, no React or three.js.
// New words are revealed three at a time, so the learner never sees the whole list in advance.
export type StepKind = "meet" | "match" | "blank" | "spelling";
type Step = {
  id: string;
  kind: StepKind;
  title: string;
  detail: string;
  /** Slice of the word set, by position: [from, to). */
  words: readonly [number, number];
};
export const PATH_STEPS = [
  {
    id: "dw:meet-1",
    kind: "meet",
    title: "First finds",
    detail: "Uncover 3 hidden words.",
    words: [0, 3],
  },
  {
    id: "dw:meet-2",
    kind: "meet",
    title: "Three more",
    detail: "Uncover 3 hidden words.",
    words: [3, 6],
  },
  {
    id: "dw:match-1",
    kind: "match",
    title: "Match sprint",
    detail: "Pair your 6 words with their meanings before the clock runs out.",
    words: [0, 6],
  },
  {
    id: "dw:blank-1",
    kind: "blank",
    title: "Fill the gap",
    detail: "Drop your 6 words into real sentences.",
    words: [0, 6],
  },
  {
    id: "dw:meet-3",
    kind: "meet",
    title: "Deeper in",
    detail: "Uncover 3 hidden words.",
    words: [6, 9],
  },
  {
    id: "dw:meet-4",
    kind: "meet",
    title: "The last three",
    detail: "Uncover the final 3 hidden words.",
    words: [9, 12],
  },
  {
    id: "dw:match-2",
    kind: "match",
    title: "Big match sprint",
    detail: "Every word you have found, against the clock.",
    words: [0, 12],
  },
  {
    id: "dw:blank-2",
    kind: "blank",
    title: "Fill the gap again",
    detail: "Drop your 6 newest words into real sentences.",
    words: [6, 12],
  },
  {
    id: "dw:spell-1",
    kind: "spelling",
    title: "Spell it out",
    detail: "Spell your first 6 words from their meanings.",
    words: [0, 6],
  },
  {
    id: "dw:spell-2",
    kind: "spelling",
    title: "The summit",
    detail: "Spell your last 6 words and reach the top.",
    words: [6, 12],
  },
] as const satisfies readonly Step[];
export type StepId = (typeof PATH_STEPS)[number]["id"];
export const STEP_IDS = PATH_STEPS.map((s) => s.id) as [StepId, ...StepId[]];
export const SECTION_WORDS = 12;
/** Pairs to clear in a match-sprint step for the stone to count. */
export const MATCH_GOAL = { "dw:match-1": 10, "dw:match-2": 14 } as const;
/** Stones shown beyond the last step, fading into the clouds. */
export const LOCKED_STONES = 4;
export const STONE_COUNT = PATH_STEPS.length + 1 + LOCKED_STONES;
/** How many stones the figure has climbed: steps count only in order from the first. */
export function climbPosition(done: readonly string[]) {
  let n = 0;
  for (const step of PATH_STEPS) {
    if (!done.includes(step.id)) break;
    n++;
  }
  return n;
}
export function nextStep(done: readonly string[]) {
  return PATH_STEPS[climbPosition(done)] ?? null;
}
/** A step can be played when it is the next one or has been passed before. */
export function canPlay(index: number, position: number) {
  return Number.isInteger(index) && index >= 0 && index <= position && index < PATH_STEPS.length;
}
/** How many words of the set the learner has uncovered after climbing `position` stones. */
export function wordsFound(position: number) {
  let found = 0;
  for (const step of PATH_STEPS.slice(0, position)) found = Math.max(found, step.words[1]);
  return found;
}
/** The words a step uses, from the set sorted by position. */
export function stepWords<T>(index: number, sorted: readonly T[]): T[] {
  const step = PATH_STEPS[index];
  return step ? sorted.slice(step.words[0], step.words[1]) : [];
}
/** The stone the figure stands on: the top one, or the stone of an earlier step being revisited. */
export function standingStone(selected: number, position: number) {
  return selected < position ? selected + 1 : position;
}
export const SPIRAL = { RADIUS: 3.2, RISE: 0.72, ANGLE: 0.66 } as const;
export function stonePosition(i: number) {
  const angle = i * SPIRAL.ANGLE;
  return {
    x: Math.cos(angle) * SPIRAL.RADIUS,
    y: i * SPIRAL.RISE,
    z: Math.sin(angle) * SPIRAL.RADIUS,
    angle,
  };
}
