// Shared question maker for the word games. Pure TypeScript.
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
/** A meaning with three words to choose from; `avoid` keeps the same word from repeating. */
export function makeQuestion(words: readonly QuizWord[], rng: Rng, avoid?: string): Question {
  if (words.length < 3) throw new Error("At least three words are needed.");
  const pool = words.filter((w) => w.word !== avoid);
  const pick = (from: readonly QuizWord[]) => from[Math.floor(rng() * from.length)] ?? from[0]!;
  const target = pick(pool);
  const others = words.filter((w) => w.word !== target.word);
  const first = pick(others);
  const second = pick(others.filter((w) => w.word !== first.word));
  const options = [target.word, first.word, second.word];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = options[i]!;
    options[i] = options[j]!;
    options[j] = a;
  }
  return { prompt: target.meaning, options, answer: options.indexOf(target.word) };
}
