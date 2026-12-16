// Rhyme Balloons rules: match authored British phonics sounds. Pure TypeScript.
import { createDifficulty, pick, record, shuffle, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";

export const RHYME = { DURATION: 75, GOAL: 8, POINTS: 60, WAIT: 0.7, MAX_SCORE: 1000 } as const;
export type SoundWord = { word: string; sounds: string; near: readonly string[]; picture?: string };
export type RhymeQuestion = { target: SoundWord; kind: "rhyme" | "initial"; options: SoundWord[]; answer: number };
export type RhymeState = {
  left: number;
  bank: readonly SoundWord[];
  question: RhymeQuestion;
  turn: number;
  popped: number;
  score: number;
  difficulty: Difficulty;
  wait: number;
  note: { ok: boolean; text: string } | null;
  outcome: "floating" | "ended";
};
// A rhyme shares the vowel and every sound after it, not merely the last consonant.
const rime = (w: SoundWord) => w.sounds.split("-").slice(-2).join("-");
const firstSound = (w: SoundWord) => w.sounds.split("-")[0] ?? "";
export function soundMatches(a: SoundWord, b: SoundWord, kind: "rhyme" | "initial") {
  return kind === "rhyme" ? rime(a) === rime(b) : firstSound(a) === firstSound(b);
}
function question(bank: readonly SoundWord[], rng: Rng, turn: number): RhymeQuestion {
  const kind = turn % 2 === 0 ? "rhyme" : "initial";
  const target = pick(rng, bank);
  const mates = target.near.map((word) => bank.find((w) => w.word === word)).filter((w): w is SoundWord => !!w && soundMatches(target, w, kind));
  const right = mates.length ? pick(rng, mates) : bank.find((w) => w.word !== target.word && soundMatches(target, w, kind));
  if (!right) return question(bank, rng, turn + 1);
  const wrong = shuffle(rng, bank.filter((w) => w.word !== target.word && w.word !== right.word && !soundMatches(target, w, kind))).slice(0, 2);
  const options = shuffle(rng, [right, ...wrong]);
  return { target, kind, options, answer: options.findIndex((w) => w.word === right.word) };
}
export function createRhyme(bank: readonly SoundWord[], rng: Rng): RhymeState {
  if (bank.length < 4) throw new Error("Learn more letter sounds before playing Rhyme Balloons.");
  return { left: RHYME.DURATION, bank, question: question(bank, rng, 0), turn: 0, popped: 0, score: 0, difficulty: createDifficulty(), wait: 0, note: null, outcome: "floating" };
}
export function answerRhyme(s: RhymeState, option: number, rng: Rng) {
  if (s.outcome !== "floating" || s.wait > 0 || !s.question.options[option]) return null;
  const ok = option === s.question.answer;
  record(s.difficulty, ok);
  if (ok) { s.popped++; s.score = Math.min(RHYME.MAX_SCORE, s.score + RHYME.POINTS + s.difficulty.level * 5); }
  s.note = { ok, text: ok ? "Matching sound! The balloon lifts the sky-boat." : `Listen again: ${s.question.target.word} needs a ${s.question.kind === "rhyme" ? "rhyming" : "matching first"} sound.` };
  s.wait = RHYME.WAIT;
  if (s.popped >= RHYME.GOAL) s.outcome = "ended";
  return ok;
}
export function stepRhyme(s: RhymeState, dt: number, rng: Rng) {
  const events: ("pop" | "wobble" | "over")[] = [];
  if (s.outcome !== "floating") return events;
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) return events;
    events.push(s.note?.ok ? "pop" : "wobble");
    s.question = question(s.bank, rng, ++s.turn);
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) { s.outcome = "ended"; events.push("over"); }
  return events;
}
