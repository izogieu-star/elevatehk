// Extra English question forms shared by staircase lessons and reviews. Pure and testable.
import type { Track } from "./quest-path";

export const SPEAKING_PAUSE_MINUTES = 15;
export const EXTRA_MODES = ["listen", "dictation", "order", "speak"] as const;
export type ExtraMode = (typeof EXTRA_MODES)[number];

export const EXTRA_LABEL: Record<ExtraMode, string> = {
  listen: "LISTEN AND CHOOSE",
  dictation: "LISTEN AND SPELL",
  order: "BUILD THE SENTENCE",
  speak: "SAY IT ALOUD",
};

/** A small mixed set added to a stone: hearing, sentence building and speaking. */
export function lessonExtras<T extends { id: string }>(
  words: readonly T[],
  stoneIndex: number,
  track: Track,
): { id: string; mode: ExtraMode }[] {
  if (!words.length) return [];
  const first = words[0]!;
  const middle = words[Math.floor(words.length / 2)]!;
  const last = words[words.length - 1]!;
  const heard: ExtraMode = stoneIndex < 4 || track === "primary" ? "listen" : "dictation";
  const extras: { id: string; mode: ExtraMode }[] = [
    { id: first.id, mode: heard },
    { id: middle.id, mode: "order" },
    { id: last.id, mode: "speak" },
  ];
  return extras.filter((x, i, all) => all.findIndex((y) => y.id === x.id && y.mode === x.mode) === i);
}

/** Words of an example, punctuation included on each tile so the completed sentence reads naturally. */
export function sentenceTiles(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter(Boolean);
}

/** A deterministic tile order that is never the original sentence when there is more than one tile. */
export function jumbleSentence(sentence: string, seed: number): string[] {
  const tiles = sentenceTiles(sentence);
  if (tiles.length < 2) return tiles;
  const shift = (Math.abs(Math.floor(seed)) % (tiles.length - 1)) + 1;
  return [...tiles.slice(shift), ...tiles.slice(0, shift)];
}

const normal = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase("en-GB")
    .replace(/[“”‘’]/g, "'")
    .replace(/\s+/g, " ");

/** Sentence ordering ignores capitalisation and repeated spaces, but keeps the words and punctuation meaningful. */
export function orderMatches(answer: string, sentence: string) {
  return normal(answer) === normal(sentence);
}

/** Recognition may add punctuation or a short determiner; it must still contain the target as a whole word. */
export function speechMatches(transcript: string, target: string) {
  const said = normal(transcript).replace(/[^a-z0-9' ]/g, "");
  const wanted = normal(target).replace(/[^a-z0-9' ]/g, "");
  if (!wanted) return false;
  if (wanted.includes(" ")) return said === wanted;
  return new RegExp(`(?:^| )${wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$| )`).test(said);
}

export function speakingPaused(until: string | null | undefined, now: number) {
  if (!until) return false;
  const time = new Date(until).getTime();
  return Number.isFinite(time) && time > now;
}

export function speakingPauseUntil(now: number) {
  return new Date(now + SPEAKING_PAUSE_MINUTES * 60_000).toISOString();
}
