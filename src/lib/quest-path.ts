// The staircase: one stone per step, climbed in order, with one staircase per chapter.
// Pure data and maths, no React or three.js.
// New words are revealed a few at a time, so the learner never sees a whole list in advance.
export type StepKind = "meet" | "match" | "blank" | "spelling";
export type Step = {
  id: string;
  kind: StepKind;
  title: string;
  detail: string;
  /** Slice of the chapter's word set, by position: [from, to). */
  words: readonly [number, number];
  /** Pairs to clear in a match sprint for the stone to count. */
  goal?: number;
};
export type Chapter = {
  /** The id of the chapter's word set. */
  id: string;
  title: string;
  topic: string;
  blurb: string;
  /** How many words the chapter hides. */
  size: number;
  steps: readonly Step[];
};
/** Every chapter has this many stones, so one staircase shape fits them all. */
export const PATH_LENGTH = 10;
/**
 * The ten stones of a chapter. Words arrive in four small groups ending at `cuts`;
 * `half` splits the chapter in two for the later practice stones.
 */
function stones(prefix: string, cuts: readonly [number, number, number, number], half: number) {
  const [a, b, c, d] = cuts;
  const uncover = (n: number, last = false) =>
    `Uncover ${last ? "the final " : ""}${n} hidden words.`;
  const steps: Step[] = [
    {
      id: `${prefix}:meet-1`,
      kind: "meet",
      title: "First finds",
      detail: uncover(a),
      words: [0, a],
    },
    {
      id: `${prefix}:meet-2`,
      kind: "meet",
      title: `${b - a} more`,
      detail: uncover(b - a),
      words: [a, b],
    },
    {
      id: `${prefix}:match-1`,
      kind: "match",
      title: "Match sprint",
      detail: `Pair your ${b} words with their meanings before the clock runs out.`,
      words: [0, b],
      goal: 10,
    },
    {
      id: `${prefix}:blank-1`,
      kind: "blank",
      title: "Fill the gap",
      detail: `Drop your ${b} words into real sentences.`,
      words: [0, b],
    },
    {
      id: `${prefix}:meet-3`,
      kind: "meet",
      title: "Deeper in",
      detail: uncover(c - b),
      words: [b, c],
    },
    {
      id: `${prefix}:meet-4`,
      kind: "meet",
      title: `The last ${d - c}`,
      detail: uncover(d - c, true),
      words: [c, d],
    },
    {
      id: `${prefix}:match-2`,
      kind: "match",
      title: "Big match sprint",
      detail: "Every word you have found here, against the clock.",
      words: [0, d],
      goal: 14,
    },
    {
      id: `${prefix}:blank-2`,
      kind: "blank",
      title: "Fill the gap again",
      detail: `Drop your ${d - half} newest words into real sentences.`,
      words: [half, d],
    },
    {
      id: `${prefix}:spell-1`,
      kind: "spelling",
      title: "Spell it out",
      detail: `Spell your first ${half} words from their meanings.`,
      words: [0, half],
    },
    {
      id: `${prefix}:spell-2`,
      kind: "spelling",
      title: "The summit",
      detail: `Spell your last ${d - half} words and reach the top.`,
      words: [half, d],
    },
  ];
  return steps;
}
export const DEFAULT_CHAPTER = "digital-world";
export const CHAPTERS: readonly Chapter[] = [
  {
    id: DEFAULT_CHAPTER,
    title: "Our digital world",
    topic: "Technology",
    blurb: "The words to talk about technology, confidently.",
    size: 12,
    steps: stones("dw", [3, 6, 9, 12], 6),
  },
  {
    id: "school-community",
    title: "School and community",
    topic: "School life",
    blurb: "Words for clubs, teamwork and the neighbourhood around you.",
    size: 10,
    steps: stones("sc", [3, 6, 8, 10], 5),
  },
  {
    id: "everyday-transactions",
    title: "Everyday transactions",
    topic: "Shopping and money",
    blurb: "Words for paying, returning and asking at the counter.",
    size: 10,
    steps: stones("et", [3, 6, 8, 10], 5),
  },
  {
    id: "expressing-opinions",
    title: "Expressing opinions",
    topic: "Discussion",
    blurb: "Words for saying what you think, and why.",
    size: 10,
    steps: stones("eo", [3, 6, 8, 10], 5),
  },
];
/** The chapter with this id, or the first chapter when the id is unknown. */
export function chapterOf(id?: string | null): Chapter {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0]!;
}
export type StepId = string;
export const STEP_IDS = CHAPTERS.flatMap((c) => c.steps.map((s) => s.id)) as [StepId, ...StepId[]];
/** The chapter and place of a stone, from its id. */
export function findStep(id: string) {
  for (const chapter of CHAPTERS) {
    const index = chapter.steps.findIndex((s) => s.id === id);
    const step = chapter.steps[index];
    if (step) return { chapter, index, step };
  }
  return null;
}
/** Stones shown beyond the last step, fading into the clouds. */
export const LOCKED_STONES = 4;
export const STONE_COUNT = PATH_LENGTH + 1 + LOCKED_STONES;
/** How many stones of a chapter the figure has climbed: steps count only in order from the first. */
export function climbPosition(done: readonly string[], chapter: Chapter) {
  let n = 0;
  for (const step of chapter.steps) {
    if (!done.includes(step.id)) break;
    n++;
  }
  return n;
}
export function nextStep(done: readonly string[], chapter: Chapter) {
  return chapter.steps[climbPosition(done, chapter)] ?? null;
}
/** A step can be played when it is the next one or has been passed before. */
export function canPlay(index: number, position: number) {
  return Number.isInteger(index) && index >= 0 && index <= position && index < PATH_LENGTH;
}
/** How many words of a chapter the learner has uncovered after climbing `position` stones. */
export function wordsFound(position: number, chapter: Chapter) {
  let found = 0;
  for (const step of chapter.steps.slice(0, position)) found = Math.max(found, step.words[1]);
  return found;
}
type Placed = { word_set_id: string; position: number };
/** A chapter's words, in the order they are uncovered. */
export function chapterWords<T extends Placed>(words: readonly T[], chapter: Chapter): T[] {
  return words.filter((w) => w.word_set_id === chapter.id).sort((a, b) => a.position - b.position);
}
/** The words a step uses, from all the words. */
export function stepWords<T extends Placed>(index: number, words: readonly T[], chapter: Chapter) {
  const step = chapter.steps[index];
  return step ? chapterWords(words, chapter).slice(step.words[0], step.words[1]) : [];
}
/** Every word the learner has uncovered so far, across all chapters. Nothing else may be shown. */
export function foundWords<T extends Placed>(words: readonly T[], done: readonly string[]): T[] {
  return CHAPTERS.flatMap((chapter) =>
    chapterWords(words, chapter).slice(0, wordsFound(climbPosition(done, chapter), chapter)),
  );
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
