// Shared question maker for the word games. Pure TypeScript.
import { pickDistractors, type DistractorWord } from "@/lib/distractors";
export type QuizWord = { word: string; meaning: string };
export type Question = { prompt: string; options: string[]; answer: number };
export type Rng = () => number;
/** One answered question: the word that was asked for, and whether it was got right. */
export type Asked = { word: string; ok: boolean };
/** Each practised word once, with whether it was got right every time it came up. */
export function practised(log: readonly Asked[], words: readonly { id: string; word: string }[]) {
  const seen = new Map<string, boolean>();
  for (const a of log) {
    const id = words.find((w) => w.word === a.word)?.id;
    if (id) seen.set(id, (seen.get(id) ?? true) && a.ok);
  }
  return [...seen].map(([id, ok]) => ({ id, ok }));
}
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * A meaning with words to choose from; `avoid` keeps the same word from repeating.
 * Wrong options come from the whole bank — as many distinct words as it can supply,
 * at least three when the bank allows — so the same set never recycles every round.
 * `choices` caps the options shown, for games with fewer places to put them.
 */
export function makeQuestion(
  bank: readonly QuizWord[],
  rng: Rng,
  avoid?: string,
  choices = 4,
): Question {
  if (bank.length < 2) throw new Error("At least two words are needed.");
  const withIds: readonly (QuizWord & DistractorWord)[] = bank.map((w, i) => ({
    ...w,
    id: `bank-${i}`,
  }));
  const pool = withIds.filter((w) => w.word !== avoid);
  const pick = (from: readonly (typeof withIds)[number][]) =>
    from[Math.floor(rng() * from.length)] ?? from[0]!;
  const target = pick(pool);
  const want = Math.min(choices - 1, Math.max(2, bank.length - 1));
  const chosen = [target, ...pickDistractors(target, withIds, rng, want)];
  const options = chosen.map((w) => w.word);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = options[i]!;
    options[i] = options[j]!;
    options[j] = a;
  }
  return { prompt: target.meaning, options, answer: options.indexOf(target.word) };
}
