// Synonym and opposite questions. Pure TypeScript, no storage.
// A pair question deepens a word the learner has already met; it never changes when the
// word comes back for review.
import { matchesAnswer } from "./quest-rules";
export type PairKind = "synonym" | "antonym";
export const PAIRS = { OPTIONS: 4 } as const;
type Paired = {
  id: string;
  word: string;
  synonyms: readonly string[];
  antonyms: readonly string[];
};
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** The answers that count for a word: its closest words, or its opposites. */
export function pairAnswers(w: Paired, kind: PairKind) {
  return kind === "synonym" ? w.synonyms : w.antonyms;
}
/** Which pair questions a word can be asked. Many nouns have no natural opposite. */
export function pairKinds(w: Paired): PairKind[] {
  return (["synonym", "antonym"] as const).filter((k) => pairAnswers(w, k).length > 0);
}
/**
 * The pair question for each word of a round, in order. Words that have an opposite take
 * turns between "find the opposite" and "closest in meaning", starting with the opposite;
 * a word without an opposite is asked for its closest word, and a word with neither is skipped.
 */
export function pairPlan<T extends Paired>(words: readonly T[]): { w: T; pair: PairKind }[] {
  let opposites = 0;
  return words.flatMap((w) => {
    const kinds = pairKinds(w);
    if (!kinds.length) return [];
    if (!kinds.includes("antonym")) return [{ w, pair: "synonym" as const }];
    const pair: PairKind = opposites++ % 2 === 0 || kinds.length === 1 ? "antonym" : "synonym";
    return [{ w, pair }];
  });
}
export function pairMatches(w: Paired, kind: PairKind, answer: string) {
  return pairAnswers(w, kind).some((x) => matchesAnswer(answer, x));
}
/**
 * One question: the word, the answer and a few choices. One choice is the "trap", the word's
 * own opposite (or closest word), and the rest come from other words the learner has found.
 * No choice other than the answer is ever a correct one.
 */
export function pairQuestion(w: Paired, kind: PairKind, pool: readonly Paired[], seed = 0) {
  const right = pairAnswers(w, kind);
  const answer = right[seed % Math.max(1, right.length)];
  if (answer === undefined) return null;
  const other: PairKind = kind === "synonym" ? "antonym" : "synonym";
  const others = pool.filter((x) => x.id !== w.id);
  const start = others.length ? seed % others.length : 0;
  const fillers = [...others.slice(start), ...others.slice(0, start)].flatMap((x) => {
    const own = pairAnswers(x, kind);
    const pick = own.length ? own : x.synonyms;
    return pick.length ? [pick[seed % pick.length]!] : [];
  });
  const choices = [answer];
  for (const c of [...pairAnswers(w, other).slice(0, 1), ...fillers]) {
    if (choices.length >= PAIRS.OPTIONS) break;
    if (same(c, w.word) || right.some((r) => same(r, c)) || choices.some((x) => same(x, c)))
      continue;
    choices.push(c);
  }
  return {
    kind,
    answer,
    choices: choices.sort((a, b) => a.localeCompare(b)),
  };
}
/** The short instruction shown above a pair question. */
export const PAIR_LABEL: Record<PairKind, string> = {
  synonym: "CLOSEST IN MEANING",
  antonym: "FIND THE OPPOSITE",
};
/** One line after a pair answer. */
export function pairFeedback(w: Paired, kind: PairKind, correct: boolean, shown: string) {
  const link = kind === "synonym" ? "is close to" : "is the opposite of";
  return correct
    ? `Yes. “${shown}” ${link} “${w.word}”.`
    : `Not this time. “${shown}” ${link} “${w.word}”.`;
}
