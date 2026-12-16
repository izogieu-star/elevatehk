// Rhyme Balloons: choose the exact word heard from taught British phonics words.
import { createDifficulty, pick, record, shuffle, type Difficulty } from "./difficulty";
import type { Rng } from "./questions";

export const RHYME = { DURATION: 75, GOAL: 8, POINTS: 60, WAIT: 0.7, MAX_SCORE: 1000 } as const;
export type SoundWord = { word: string; sounds: string; near: readonly string[]; picture?: string };
export type RhymeQuestion = { target: SoundWord; options: SoundWord[]; answer: number };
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
function question(bank: readonly SoundWord[], rng: Rng): RhymeQuestion {
  const target = pick(rng, bank);
  const wrong = shuffle(rng, bank.filter((w) => w.word !== target.word)).slice(0, 2);
  const options = shuffle(rng, [target, ...wrong]);
  return { target, options, answer: options.findIndex((w) => w.word === target.word) };
}
export function createRhyme(bank: readonly SoundWord[], rng: Rng): RhymeState {
  bank = [...new Map(bank.map((w) => [w.word, w])).values()];
  if (bank.length < 3) throw new Error("Learn more letter sounds before playing Rhyme Balloons.");
  return { left: RHYME.DURATION, bank, question: question(bank, rng), turn: 0, popped: 0, score: 0, difficulty: createDifficulty(), wait: 0, note: null, outcome: "floating" };
}
export function answerRhyme(s: RhymeState, option: number, rng: Rng) {
  if (s.outcome !== "floating" || s.wait > 0 || !s.question.options[option]) return null;
  const ok = option === s.question.answer;
  record(s.difficulty, ok);
  if (ok) { s.popped++; s.score = Math.min(RHYME.MAX_SCORE, s.score + RHYME.POINTS + s.difficulty.level * 5); }
  s.note = { ok, text: ok ? "That’s the word! The balloon pops." : `The word was “${s.question.target.word}”. Try the next one.` };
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
    s.turn++;
    s.question = question(s.bank, rng);
    return events;
  }
  s.left = Math.max(0, s.left - dt);
  if (s.left <= 0) { s.outcome = "ended"; events.push("over"); }
  return events;
}
