// The staircase: one stone per step, climbed in order. Pure data and maths, no React or three.js.
export const PATH_STEPS = [
  {
    id: "digital-world:meaning",
    kind: "Vocabulary",
    title: "Meet and match",
    detail: "Learn 12 words, then match their meanings.",
  },
  {
    id: "digital-world:blank",
    kind: "Vocabulary",
    title: "Fill the blank",
    detail: "Drop each word into the right sentence.",
  },
  {
    id: "digital-world:spelling",
    kind: "Vocabulary",
    title: "Spell it out",
    detail: "Spell every word from its meaning.",
  },
  {
    id: "tech-email:writing",
    kind: "Writing",
    title: "Write your email",
    detail: "100–200 words, with coaching on your draft.",
  },
  {
    id: "tech-email:revision",
    kind: "Writing",
    title: "Polish your draft",
    detail: "Revise your email using the coach’s advice.",
  },
] as const;
export type StepId = (typeof PATH_STEPS)[number]["id"];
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
