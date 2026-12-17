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
/** The two sides of the app: Primary (ages 6–12) and Secondary (ages 12–18). */
export type Track = "primary" | "secondary";
export const TRACKS: readonly Track[] = ["primary", "secondary"];
export const TRACK_LABEL: Record<Track, string> = { primary: "Primary", secondary: "Secondary" };
export function trackOf(value?: string | null): Track {
  return value === "primary" ? "primary" : "secondary";
}
export type Chapter = {
  /** The id of the chapter's word set. */
  id: string;
  track: Track;
  title: string;
  topic: string;
  blurb: string;
  /** How many words the chapter hides. */
  size: number;
  steps: readonly Step[];
};
/** Every chapter has this many stones, so one staircase shape fits them all. */
export const PATH_LENGTH = 10;
/** A short run of stones inside a chapter: learn its words, then its checkpoint gates the next unit. */
export type Unit = { id: string; title: string; blurb: string; /** Stone indexes of this chapter, in order. */ steps: readonly number[] };
/**
 * The three units of a chapter, in climbing order. A unit's last stone is its checkpoint:
 * finishing it completes the unit. Indexes are consecutive slices 0–3, 4–6, 7–9.
 */
function units(prefix: string): Unit[] {
  const names = [
    ["First steps", "Meet your first words and put them to work."],
    ["Deeper in", "More words, and everything you have so far."],
    ["The summit", "The whole chapter, from memory."],
  ] as const;
  const ranges = [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]];
  return ranges.map((steps, u) => ({
    id: `${prefix}:unit-${u + 1}`,
    title: names[u]![0],
    blurb: names[u]![1],
    steps,
  }));
}
/** The three units of a chapter, each ending at its checkpoint stone. */
export function unitsOf(chapter: Chapter): Unit[] {
  return units(chapter.id);
}
/** The unit a stone belongs to. */
export function unitOf(chapter: Chapter, index: number): Unit {
  return unitsOf(chapter).find((u) => u.steps.includes(index)) ?? unitsOf(chapter)[0]!;
}
/** A unit is complete when every one of its stones is done; only then is the next unlocked. */
export function unitComplete(unit: Unit, done: readonly string[], chapter: Chapter) {
  return unit.steps.every((i) => done.includes(chapter.steps[i]!.id));
}
/** The unit to climb next, or null when every unit is done. */
export function nextUnit(done: readonly string[], chapter: Chapter): Unit | null {
  return unitsOf(chapter).find((u) => !unitComplete(u, done, chapter)) ?? null;
}
/**
 * The ten stones of a chapter. Words arrive in four small groups ending at `cuts`;
 * `half` splits the chapter in two for the later practice stones.
 */
function stones(prefix: string, cuts: readonly [number, number, number, number], half: number) {
  const [a, b, c, d] = cuts;
  const uncover = (n: number, last = false) =>
    `Meet ${last ? "the final " : ""}${n} new words.`;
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
/** The Secondary "Level A" word units: fifteen units of two chapters each. */
export const UNIT_COUNT = 15;
/** Units whose second chapter holds nine words, because one of theirs is taught elsewhere. */
const SHORT_UNITS: readonly number[] = [8, 9, 10];
function unitChapters(): Chapter[] {
  return Array.from({ length: UNIT_COUNT }, (_, i) => i + 1).flatMap((unit) =>
    (["a", "b"] as const).map((part) => {
      const short = part === "b" && SHORT_UNITS.includes(unit);
      return {
        id: `unit-${unit}${part}`,
        track: "secondary" as const,
        // "Set", not "Unit": inside a chapter, "unit" already names its three runs of stones.
        title: `Set ${unit} · Part ${part.toUpperCase()}`,
        topic: "Level A",
        blurb: "Wide-ranging words for reading, writing and discussion.",
        size: short ? 9 : 10,
        steps: stones(`u${unit}${part}`, short ? [3, 5, 7, 9] : [3, 6, 8, 10], 5),
      };
    }),
  );
}
export const DEFAULT_CHAPTER = "digital-world";
export const CHAPTERS: readonly Chapter[] = [
  {
    id: DEFAULT_CHAPTER,
    track: "secondary",
    title: "Our digital world",
    topic: "Technology",
    blurb: "The words to talk about technology, confidently.",
    size: 12,
    steps: stones("dw", [3, 6, 9, 12], 6),
  },
  {
    id: "school-community",
    track: "secondary",
    title: "School and community",
    topic: "School life",
    blurb: "Words for clubs, teamwork and the neighbourhood around you.",
    size: 12,
    steps: stones("sc", [3, 6, 9, 12], 6),
  },
  {
    id: "everyday-transactions",
    track: "secondary",
    title: "Everyday transactions",
    topic: "Shopping and money",
    blurb: "Words for paying, returning and asking at the counter.",
    size: 12,
    steps: stones("et", [3, 6, 9, 12], 6),
  },
  {
    id: "expressing-opinions",
    track: "secondary",
    title: "Expressing opinions",
    topic: "Discussion",
    blurb: "Words for saying what you think, and why.",
    size: 12,
    steps: stones("eo", [3, 6, 9, 12], 6),
  },
  {
    id: "p-my-day",
    track: "primary",
    title: "My day",
    topic: "Every day",
    blurb: "Words for mornings, meals and school days.",
    size: 10,
    steps: stones("pd", [3, 6, 8, 10], 5),
  },
  {
    id: "p-animals",
    track: "primary",
    title: "Animals and nature",
    topic: "Nature",
    blurb: "Words for creatures big and small.",
    size: 10,
    steps: stones("pa", [3, 6, 8, 10], 5),
  },
  {
    id: "p-feelings",
    track: "primary",
    title: "Feelings and friends",
    topic: "Feelings",
    blurb: "Words for how you feel.",
    size: 10,
    steps: stones("pf", [3, 6, 8, 10], 5),
  },
  {
    id: "p-food",
    track: "primary",
    title: "Food and festivals",
    topic: "Food",
    blurb: "Words for cha chaan tengs, dim sum and festivals.",
    size: 10,
    steps: stones("pfd", [3, 6, 8, 10], 5),
  },
  {
    id: "p-hongkong",
    track: "primary",
    title: "Around Hong Kong",
    topic: "Places",
    blurb: "Words for the places and transport of our city.",
    size: 10,
    steps: stones("phk", [3, 6, 8, 10], 5),
  },
  {
    id: "p-weather",
    track: "primary",
    title: "Weather and seasons",
    topic: "Weather",
    blurb: "Words for sunshine, typhoons and the turning year.",
    size: 10,
    steps: stones("pwe", [3, 6, 8, 10], 5),
  },
  ...unitChapters(),
];
/** A track's chapters, in order. A learner only ever sees the chapters of their own track. */
export function chaptersOf(track: Track): Chapter[] {
  return CHAPTERS.filter((c) => c.track === track);
}
/** A chapter's number among the chapters of its track, from 1. */
export function sectionOf(chapter: Chapter) {
  return chaptersOf(chapter.track).indexOf(chapter) + 1;
}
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
/**
 * The chapter to open when a learner moves to a track: one they have started and not
 * finished, else the first they have not finished, else the track's first.
 */
export function chapterFor(track: Track, done: readonly string[]): Chapter {
  const all = chaptersOf(track);
  const at = (c: Chapter) => climbPosition(done, c);
  return (
    all.find((c) => at(c) > 0 && at(c) < PATH_LENGTH) ??
    all.find((c) => at(c) < PATH_LENGTH) ??
    all[0]!
  );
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
/**
 * Every word the learner has uncovered so far, across all chapters, or across one track's
 * chapters when a track is given. Nothing else may be shown.
 */
export function foundWords<T extends Placed>(
  words: readonly T[],
  done: readonly string[],
  track?: Track,
): T[] {
  return (track ? chaptersOf(track) : CHAPTERS).flatMap((chapter) =>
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
