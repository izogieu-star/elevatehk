// Scroll Mender rules: find the wrongly used word in each new sentence and pick its replacement. Pure TypeScript.
import type { Rng } from "./questions";
import { createDifficulty, record, shuffle, type Difficulty } from "./difficulty";
import { PASSAGES, type Passage } from "./mend-bank";
export const MEND = {
  DURATION: 90,
  LEVELS: 5,
  /** Scrolls to mend for the mission to count as complete. */
  GOAL: 2,
  SPOT_POINTS: 10,
  FIX_POINTS: 20,
  CLEAR_POINTS: 30,
  /** Seconds given back; the clock never goes above DURATION. */
  FIX_SECONDS: 3,
  CLEAR_SECONDS: 30,
  /** Seconds lost for tapping a word that was fine, and for choosing the wrong replacement. */
  WORD_SLIP: 3,
  CARD_SLIP: 5,
  /** A scroll mended with at most this many slips brings a harder one; this many or more, an easier one. */
  UP_SLIPS: 1,
  DOWN_SLIPS: 3,
  /** How long a finished scroll stays up for a look before the next arrives; the clock waits. */
  REVIEW_TIME: 2.6,
  NOTE_TIME: 1.6,
  MAX_SCORE: 1000,
} as const;
export type FixKind = "meaning" | "lookalike";
export type Fix = { right: string; wrong: string; decoy: string; kind: FixKind };
export type Token = { pre: string; word: string; post: string; fix?: Fix };
export type Verdict = "spot" | "fix" | "slip";
export type MendEvent = "mended" | "dusk";
export type MendNote = { kind: Verdict; text: string; t: number };
export type MendState = {
  left: number;
  level: number;
  /** Highest level reached this round: saved as the mission stage. */
  top: number;
  passage: Passage;
  lines: Token[][];
  /** The sentence being mended; earlier ones are done, later ones not yet shown. */
  line: number;
  /** Mended words of this scroll, as "line-token". */
  fixed: string[];
  spotted: string[];
  /** The wrong word found and waiting for its replacement. */
  pick: number | null;
  cards: string[];
  note: MendNote | null;
  /** Counts down while a finished scroll is shown before the next. */
  swap: number;
  cheer: boolean;
  slips: number;
  mended: number;
  fixes: number;
  seen: string[];
  difficulty: Difficulty;
  score: number;
  outcome: "mending" | "dusk";
};
const MARK = /\[([^\]|~]+)([|~])([^\]|~]+)\2([^\]|~]+)\]/;
/** Split a sentence into tappable words, keeping punctuation outside each word. */
export function parseLine(line: string): Token[] {
  return line.split(" ").map((chunk) => {
    const hit = MARK.exec(chunk);
    if (hit) {
      const [all, right = "", sep, wrong = "", decoy = ""] = hit;
      return {
        pre: chunk.slice(0, hit.index),
        word: wrong,
        post: chunk.slice(hit.index + all.length),
        fix: { right, wrong, decoy, kind: sep === "~" ? "lookalike" : "meaning" },
      };
    }
    const parts = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(chunk);
    return { pre: parts?.[1] ?? "", word: parts?.[2] ?? chunk, post: parts?.[3] ?? "" };
  });
}
const clampLevel = (level: number) => Math.min(MEND.LEVELS, Math.max(1, Math.round(level)));
function deal(level: number, seen: readonly string[], rng: Rng) {
  const all = PASSAGES.filter((p) => p.level === level);
  const unseen = all.filter((p) => !seen.includes(p.id));
  // Once a level's scrolls are used up, a neighbouring level's fresh one beats a repeat.
  const near = PASSAGES.filter((p) => !seen.includes(p.id)).sort(
    (a, b) => Math.abs(a.level - level) - Math.abs(b.level - level),
  );
  const closest = near.filter((p) => p.level === near[0]?.level);
  const pool = unseen.length ? unseen : closest.length ? closest : all;
  const passage = pool[Math.floor(rng() * pool.length)];
  if (!passage) throw new Error("No scroll for this level.");
  return { passage, lines: passage.lines.map(parseLine) };
}
/** `start` is the level the learner last reached, so accurate mending keeps bringing harder scrolls. */
export function createMend(rng: Rng, start = 1): MendState {
  const level = clampLevel(start);
  const first = deal(level, [], rng);
  return {
    left: MEND.DURATION,
    level,
    top: level,
    ...first,
    line: 0,
    fixed: [],
    spotted: [],
    pick: null,
    cards: [],
    note: null,
    swap: 0,
    cheer: false,
    slips: 0,
    mended: 0,
    fixes: 0,
    seen: [first.passage.id],
    difficulty: createDifficulty(),
    score: 0,
    outcome: "mending",
  };
}
const open = (s: MendState) => s.outcome === "mending" && s.swap <= 0;
const id = (line: number, i: number) => `${line}-${i}`;
const isFixed = (s: MendState, line: number, i: number) => s.fixed.includes(id(line, i));
/** Wrong words still to mend in the sentence on show. */
export function toFix(s: MendState) {
  return (s.lines[s.line] ?? []).filter((t, i) => t.fix && !isFixed(s, s.line, i)).length;
}
/** What kind of slip to look for next, used as a gentle nudge on the first levels. */
export function nextKind(s: MendState): FixKind | null {
  const token = (s.lines[s.line] ?? []).find((t, i) => t.fix && !isFixed(s, s.line, i));
  return token?.fix?.kind ?? null;
}
function slip(s: MendState, seconds: number, text: string): Verdict {
  s.left = Math.max(0, s.left - seconds);
  s.slips++;
  record(s.difficulty, false);
  s.note = { kind: "slip", text, t: MEND.NOTE_TIME };
  return "slip";
}
/** Tap word `i` of the current sentence: a wrongly used word is picked up, a sound one costs time. */
export function tapWord(s: MendState, i: number, rng: Rng): Verdict | null {
  const token = s.lines[s.line]?.[i];
  if (!open(s) || !token) return null;
  const mine = id(s.line, i);
  if (token.fix && !s.fixed.includes(mine)) {
    if (s.pick === i) return null;
    s.pick = i;
    s.cards = shuffle(rng, [token.fix.right, token.fix.decoy]);
    if (!s.spotted.includes(mine)) {
      s.spotted.push(mine);
      s.score = Math.min(MEND.MAX_SCORE, s.score + MEND.SPOT_POINTS);
    }
    s.note = { kind: "spot", text: `Found it: ${token.word}`, t: MEND.NOTE_TIME };
    return "spot";
  }
  // While a word is waiting for its replacement, a stray tap elsewhere costs nothing.
  if (s.pick !== null) return null;
  return slip(s, MEND.WORD_SLIP, `“${token.word}” is fine · −${MEND.WORD_SLIP}s`);
}
function finishScroll(s: MendState) {
  s.mended++;
  s.score = Math.min(MEND.MAX_SCORE, s.score + MEND.CLEAR_POINTS);
  s.left = Math.min(MEND.DURATION, s.left + MEND.CLEAR_SECONDS);
  s.swap = MEND.REVIEW_TIME;
  s.cheer = true;
}
/** Choose a replacement for the picked word. A wrong choice costs time and the right word is written in. */
export function choose(s: MendState, word: string): Verdict | null {
  const token = s.pick === null ? undefined : s.lines[s.line]?.[s.pick];
  if (!open(s) || s.pick === null || !token?.fix || !s.cards.includes(word)) return null;
  const right = word === token.fix.right;
  s.fixed.push(id(s.line, s.pick));
  s.pick = null;
  s.cards = [];
  let verdict: Verdict;
  if (right) {
    s.fixes++;
    record(s.difficulty, true);
    s.score = Math.min(MEND.MAX_SCORE, s.score + MEND.FIX_POINTS);
    s.left = Math.min(MEND.DURATION, s.left + MEND.FIX_SECONDS);
    s.note = { kind: "fix", text: `${token.fix.right} +${MEND.FIX_POINTS}`, t: MEND.NOTE_TIME };
    verdict = "fix";
  } else {
    verdict = slip(s, MEND.CARD_SLIP, `It was “${token.fix.right}” · −${MEND.CARD_SLIP}s`);
  }
  if (toFix(s) === 0) {
    if (s.line + 1 < s.lines.length) s.line++;
    else finishScroll(s);
  }
  return verdict;
}
/** The word a token shows now: its mended form once fixed. */
export function shown(s: MendState, line: number, i: number) {
  const token = s.lines[line]?.[i];
  if (!token) return "";
  return token.fix && isFixed(s, line, i) ? token.fix.right : token.word;
}
export type WordView = {
  pre: string;
  word: string;
  post: string;
  state: "plain" | "picked" | "mended";
};
/** The sentences revealed so far, ready to draw. */
export function page(s: MendState): WordView[][] {
  return s.lines.slice(0, s.line + 1).map((tokens, line) =>
    tokens.map((t, i) => ({
      pre: t.pre,
      word: shown(s, line, i),
      post: t.post,
      state: isFixed(s, line, i)
        ? "mended"
        : line === s.line && s.pick === i
          ? "picked"
          : "plain",
    })),
  );
}
export function stepMend(s: MendState, dt: number, rng: Rng): MendEvent[] {
  if (s.outcome !== "mending") return [];
  const events: MendEvent[] = [];
  if (s.cheer) {
    s.cheer = false;
    events.push("mended");
  }
  if (s.note && (s.note.t -= dt) <= 0) s.note = null;
  if (s.swap > 0) {
    s.swap -= dt;
    if (s.swap > 0) return events;
    // Accurate mending brings a harder scroll; a rough one eases off.
    if (s.slips <= MEND.UP_SLIPS) s.level = clampLevel(s.level + 1);
    else if (s.slips >= MEND.DOWN_SLIPS) s.level = clampLevel(s.level - 1);
    s.top = Math.max(s.top, s.level);
    const next = deal(s.level, s.seen, rng);
    s.passage = next.passage;
    s.lines = next.lines;
    s.seen.push(next.passage.id);
    s.line = 0;
    s.fixed = [];
    s.spotted = [];
    s.slips = 0;
    return events;
  }
  s.left -= dt;
  if (s.left <= 0) {
    s.left = 0;
    s.outcome = "dusk";
    events.push("dusk");
  }
  return events;
}
