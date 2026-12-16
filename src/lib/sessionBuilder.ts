// Chooses what a short review session contains. Pure TypeScript, no storage.
import { isDue, recallNow, type Evidence, type Memory } from "./memoryEngine";
import { matchesAnswer } from "./quest-rules";
import { pairFeedback, pairMatches, type PairKind } from "./wordPairs";
import { orderMatches, speechMatches, type ExtraMode } from "./lessonQuestions";
export const SESSION = {
  /** Words in one session. Missed words add one extra question each. */
  SIZE: 6,
  /** At most this many never-practised words join a session. */
  NEW_MAX: 2,
  OPTIONS: 4,
  /** At most this many closest-word or opposite questions are added to a session. */
  PAIRS: 2,
} as const;
/**
 * How a word is asked: pick its meaning ("recognition"), type it from its meaning
 * ("recall"), type it into a new sentence ("use"), or, after a miss, pick it for a
 * different sentence near the end ("revisit"). A few words are also asked for their closest
 * word ("synonym") or their opposite ("antonym"), after the word itself has been answered.
 */
export type Mode = "recognition" | "recall" | "use" | "revisit" | PairKind | ExtraMode;
/** `pairs` lists the pair questions a word can be asked; leave it out for none. */
export type Candidate = { id: string; memory: Memory | null; pairs?: readonly PairKind[] };
export type Item = { id: string; mode: Mode };
const ORDER: Record<Mode, number> = {
  recognition: 0,
  recall: 1,
  use: 2,
  synonym: 3,
  antonym: 3,
  listen: 3,
  dictation: 3,
  order: 3,
  speak: 3,
  revisit: 4,
};
export const isPair = (mode: Mode): mode is PairKind => mode === "synonym" || mode === "antonym";
/** A word moves from recognition to unaided recall to use in context as it gets stronger. */
export function nextMode(m: Memory | null): Exclude<Mode, "revisit"> {
  if (!m || !m.lastCorrect) return "recognition";
  if (m.strongDays === 0) return "recall";
  return m.strongDays % 2 === 1 ? "use" : "recall";
}
export function dueWords(candidates: readonly Candidate[], now: number) {
  return candidates.filter((c) => c.memory && isDue(c.memory, now));
}
/**
 * Due words first, the lowest estimated recall first; then a few never-practised words if
 * there is room. With `extra`, words that are not due yet fill what is left, weakest first.
 */
export function buildSession(
  candidates: readonly Candidate[],
  now: number,
  options: { size?: number; newMax?: number; extra?: boolean; enrich?: boolean } = {},
): Item[] {
  const size = options.size ?? SESSION.SIZE;
  const weakestFirst = (a: Candidate, b: Candidate) =>
    recallNow(a.memory!, now) - recallNow(b.memory!, now);
  const reviewed = candidates.filter((c) => c.memory);
  const due = reviewed.filter((c) => isDue(c.memory!, now)).sort(weakestFirst);
  const picked = due.slice(0, size);
  const fresh = candidates.filter((c) => !c.memory);
  picked.push(...fresh.slice(0, Math.min(options.newMax ?? SESSION.NEW_MAX, size - picked.length)));
  if (options.extra) {
    const early = reviewed.filter((c) => !isDue(c.memory!, now)).sort(weakestFirst);
    picked.push(...early.slice(0, size - picked.length));
  }
  const main: Item[] = picked.map((c) => ({ id: c.id, mode: nextMode(c.memory) }));
  const extras: Item[] = options.enrich
    ? picked.slice(0, 3).map((c, i) => ({
        id: c.id,
        mode: (["dictation", "order", "speak"] as const)[i]!,
      }))
    : [];
  return [...main, ...pairItems(picked), ...extras]
    .map((q, i) => ({ ...q, i }))
    .sort((a, b) => ORDER[a.mode] - ORDER[b.mode] || a.i - b.i)
    .map(({ id, mode }) => ({ id, mode }));
}
/**
 * The pair questions for a session: one closest-word question and, when a word has one, one
 * opposite question, each for a different word. They are extra questions, asked after the
 * word itself.
 */
function pairItems(picked: readonly Candidate[]): Item[] {
  const items: Item[] = [];
  // Opposites are scarcer, so one is placed first; closest-word questions fill the rest.
  const kinds: PairKind[] = ["antonym", "synonym", "synonym"];
  for (const kind of kinds) {
    if (items.length >= SESSION.PAIRS) break;
    const c = picked.find((x) => x.pairs?.includes(kind) && !items.some((q) => q.id === x.id));
    if (c) items.push({ id: c.id, mode: kind });
  }
  return items;
}
/** After a miss at `at`, the word comes back once at the end of the session. */
export function withRevisit(queue: readonly Item[], at: number): Item[] {
  const missed = queue[at];
  // A missed pair question shows the answer and moves on: it is about the word's relatives.
  if (!missed || missed.mode === "revisit" || isPair(missed.mode) || ["order", "speak", "listen"].includes(missed.mode)) return [...queue];
  if (queue.some((q) => q.id === missed.id && q.mode === "revisit")) return [...queue];
  return [...queue, { id: missed.id, mode: "revisit" }];
}
/** What a correct answer in this mode shows. A hint or a second try makes it weak evidence. */
export function evidenceOf(mode: Mode, hinted: boolean): Evidence {
  if (mode === "recognition" || isPair(mode)) return "recognition";
  if (mode === "listen" || mode === "order" || mode === "speak") return "recognition";
  if (mode === "revisit" || hinted) return "hinted";
  if (mode === "dictation") return "recall";
  return mode;
}
type Taught = {
  word: string;
  meaning: string;
  example: string;
  cloze: string | null;
  usage_tip: string | null;
  collocations: readonly string[];
};
type Checked = {
  id: string;
  word: string;
  meaning: string;
  synonyms: readonly string[];
  antonyms: readonly string[];
};
/** Whether an answer is right for the way the word was asked. Used on the device and the server. */
export function rightAnswer(w: Checked & { example?: string }, mode: Mode, answer: string) {
  if (isPair(mode)) return pairMatches(w, mode, answer);
  if (mode === "order") return orderMatches(answer, w.example ?? "");
  if (mode === "speak") return speechMatches(answer, w.word);
  return matchesAnswer(answer, mode === "recognition" ? w.meaning : w.word);
}
/**
 * Whether an answer feeds the word's memory. Pair questions do not: missing a word's
 * opposite must never make a remembered word come back sooner.
 */
export const countsForMemory = (mode: Mode) => !isPair(mode) && !["speak", "order", "listen"].includes(mode);
const GAP = /_{3,}/;
/** The sentence with a gap for the word. A revisit uses a different sentence from the first try. */
export function gapSentence(w: Taught, other = false) {
  const fromExample = w.example.replace(new RegExp(`\\b${w.word}\\b`, "i"), "_____");
  if (other || !w.cloze || !GAP.test(w.cloze)) return fromExample;
  return w.cloze.replace(GAP, "_____");
}
/** One or two lines after an answer: what worked or what to fix, then a usage tip. */
export function feedbackFor(w: Taught, mode: Mode, correct: boolean, hinted: boolean, shown = "") {
  if (mode === "speak")
    return [correct ? "Clear speaking. Nicely done." : `I heard something different. The target is “${w.word}”; listen and try again next time.`];
  if (mode === "order")
    return [correct ? "That sentence works." : `Not this order. The sentence is: “${w.example}”.`];
  if (mode === "dictation")
    return [correct ? "You heard it and spelled it." : `The word is “${w.word}”. Listen once more.`];
  if (isPair(mode))
    return [
      pairFeedback({ id: "", word: w.word, synonyms: [], antonyms: [] }, mode, correct, shown),
    ];
  const first = !correct
    ? mode === "recognition"
      ? `Not this time. “${w.word}” means ${w.meaning}.`
      : `Not this time. The word is “${w.word}”: ${w.meaning}.`
    : mode === "recognition"
      ? `Yes. “${w.word}” means ${w.meaning}.`
      : mode === "revisit"
        ? `That’s it: “${w.word}”. It will come back a little sooner so it sticks.`
        : hinted
          ? `Right, with a little help. Next time try “${w.word}” without it.`
          : mode === "recall"
            ? `Right, and from memory. That is what makes “${w.word}” stick.`
            : `It fits. You used “${w.word}” in a new sentence.`;
  const tip = w.usage_tip
    ? `Tip: ${w.usage_tip}`
    : w.collocations.length
      ? `Often seen as: ${w.collocations.join(", ")}.`
      : null;
  return tip ? [first, tip] : [first];
}
