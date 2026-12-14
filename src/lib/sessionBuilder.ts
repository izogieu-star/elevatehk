// Chooses what a short review session contains. Pure TypeScript, no storage.
import { isDue, recallNow, type Evidence, type Memory } from "./memoryEngine";
export const SESSION = {
  /** Words in one session. Missed words add one extra question each. */
  SIZE: 6,
  /** At most this many never-practised words join a session. */
  NEW_MAX: 2,
  OPTIONS: 4,
} as const;
/**
 * How a word is asked: pick its meaning ("recognition"), type it from its meaning
 * ("recall"), type it into a new sentence ("use"), or, after a miss, pick it for a
 * different sentence near the end ("revisit").
 */
export type Mode = "recognition" | "recall" | "use" | "revisit";
export type Candidate = { id: string; memory: Memory | null };
export type Item = { id: string; mode: Mode };
const ORDER: Record<Mode, number> = { recognition: 0, recall: 1, use: 2, revisit: 3 };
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
  options: { size?: number; newMax?: number; extra?: boolean } = {},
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
  return picked
    .map((c, i) => ({ id: c.id, mode: nextMode(c.memory), i }))
    .sort((a, b) => ORDER[a.mode] - ORDER[b.mode] || a.i - b.i)
    .map(({ id, mode }) => ({ id, mode }));
}
/** After a miss at `at`, the word comes back once at the end of the session. */
export function withRevisit(queue: readonly Item[], at: number): Item[] {
  const missed = queue[at];
  if (!missed || missed.mode === "revisit") return [...queue];
  if (queue.some((q) => q.id === missed.id && q.mode === "revisit")) return [...queue];
  return [...queue, { id: missed.id, mode: "revisit" }];
}
/** What a correct answer in this mode shows. A hint or a second try makes it weak evidence. */
export function evidenceOf(mode: Mode, hinted: boolean): Evidence {
  if (mode === "recognition") return "recognition";
  if (mode === "revisit" || hinted) return "hinted";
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
const GAP = /_{3,}/;
/** The sentence with a gap for the word. A revisit uses a different sentence from the first try. */
export function gapSentence(w: Taught, other = false) {
  const fromExample = w.example.replace(new RegExp(`\\b${w.word}\\b`, "i"), "_____");
  if (other || !w.cloze || !GAP.test(w.cloze)) return fromExample;
  return w.cloze.replace(GAP, "_____");
}
/** One or two lines after an answer: what worked or what to fix, then a usage tip. */
export function feedbackFor(w: Taught, mode: Mode, correct: boolean, hinted: boolean) {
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
