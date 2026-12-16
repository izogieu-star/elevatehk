// Picking believable wrong answers for a question. Pure TypeScript.
// A distractor must ask for real knowledge: it comes from the learner's own unlocked
// words, and words near the target in meaning are favoured so elimination by pattern
// or by "that meaning is from another topic" does not work.
export type Rng = () => number;
export type DistractorWord = {
  id: string;
  word: string;
  meaning: string;
  part?: string;
  synonyms?: readonly string[];
  antonyms?: readonly string[];
};

const WORD_RE = /[a-z']+/g;

/** How many meanings share a word with the target's meaning: the core of "same topic". */
function overlap(a: string, b: string): number {
  const wordsOf = (s: string) => s.toLowerCase().match(WORD_RE) ?? [];
  const as = new Set(wordsOf(a));
  let shared = 0;
  for (const w of wordsOf(b)) if (as.has(w)) shared++;
  return shared;
}

/** Are the two words the same word (so its meaning cannot be a distractor)? */
export const sameWord = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Would this meaning be a wrong but defensible answer for the target? Filter these out. */
function ambiguousWith(meaning: string, w: DistractorWord): boolean {
  const synonyms = w.synonyms ?? [];
  const antonyms = w.antonyms ?? [];
  // The distractor's own word appears in the target's synonyms or antonyms lists.
  const linked = [...synonyms, ...antonyms].some((s) => meaning.toLowerCase().includes(s.toLowerCase()));
  return linked;
}

/**
 * Pick up to `count` distractor words for the target from the bank.
 * Words sharing a meaning word with the target come first (same topic), then the rest;
 * within each tier the rng rotates so different rounds draw different words.
 * Already-chosen ids are skipped, and the target itself is never chosen.
 */
export function pickDistractors(
  target: DistractorWord,
  bank: readonly DistractorWord[],
  rng: Rng,
  count: number,
  skip: readonly string[] = [],
): DistractorWord[] {
  const banned = new Set([target.id, ...skip]);
  const candidates = bank.filter(
    (w) => !banned.has(w.id) && !sameWord(w.word, target.word),
  );
  const scored = candidates
    .map((w) => ({ w, near: overlap(target.meaning, w.meaning) > 0 || ambiguousWith(target.meaning, w) }))
    .sort((a, b) => Number(b.near) - Number(a.near));
  const near = scored.filter((s) => s.near).map((s) => s.w);
  const far = scored.filter((s) => !s.near).map((s) => s.w);
  const rotate = (list: DistractorWord[]) => {
    if (!list.length) return list;
    const start = Math.floor(rng() * list.length);
    return [...list.slice(start), ...list.slice(0, start)];
  };
  const out: DistractorWord[] = [];
  for (const w of [...rotate(near), ...rotate(far)]) {
    // Two distractors must not be the same word twice.
    if (out.some((x) => sameWord(x.word, w.word))) continue;
    out.push(w);
    if (out.length >= count) break;
  }
  return out;
}
