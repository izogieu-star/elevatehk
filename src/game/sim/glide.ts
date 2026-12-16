// Skyward Glide rules. Pure TypeScript: right answers lift the bird, time pulls it down.
import { makeQuestion, type Asked, type Question, type QuizWord, type Rng } from "./questions";
export const GLIDE = {
  JOURNEY: 60,
  START_ALTITUDE: 0.62,
  SINK: 0.04,
  SINK_GROWTH: 0.025,
  LIFT: 0.2,
  DIP: 0.08,
  POINTS: 10,
  HOME_BONUS: 50,
  MAX_SCORE: 1000,
  BOOST_TIME: 0.9,
} as const;
/** Easier settings for Primary learners: a longer flight that sinks more slowly. */
export const GLIDE_GENTLE = { JOURNEY: 75, SINK: 0.025, SINK_GROWTH: 0.015 } as const;
export type GlideEvent = "home" | "resting";
export type GlideState = {
  time: number;
  altitude: number;
  distance: number;
  score: number;
  correct: number;
  answered: number;
  /** Every question answered this round, for the word memory. */
  log: Asked[];
  boost: number;
  question: Question;
  /** Primary pool: a longer, gentler flight. */
  gentle: boolean;
  outcome: "flying" | "home" | "resting";
};
export function createGlide(words: readonly QuizWord[], rng: Rng, gentle = false): GlideState {
  return {
    time: 0,
    altitude: GLIDE.START_ALTITUDE,
    distance: 0,
    score: 0,
    correct: 0,
    answered: 0,
    log: [],
    boost: 0,
    question: makeQuestion(words, rng),
    gentle,
    outcome: "flying",
  };
}
export function answerGlide(
  s: GlideState,
  choice: number,
  words: readonly QuizWord[],
  rng: Rng,
): "lift" | "dip" | null {
  if (s.outcome !== "flying") return null;
  const right = choice === s.question.answer;
  const asked = s.question.options[s.question.answer];
  s.answered++;
  s.log.push({ word: asked ?? "", ok: right });
  if (right) {
    s.correct++;
    s.score = Math.min(GLIDE.MAX_SCORE, s.score + GLIDE.POINTS);
    s.altitude = Math.min(1, s.altitude + GLIDE.LIFT);
    s.boost = GLIDE.BOOST_TIME;
  } else s.altitude = Math.max(0, s.altitude - GLIDE.DIP);
  s.question = makeQuestion(words, rng, asked);
  return right ? "lift" : "dip";
}
export function stepGlide(s: GlideState, dt: number) {
  const events: GlideEvent[] = [];
  if (s.outcome !== "flying") return events;
  s.time += dt;
  s.boost = Math.max(0, s.boost - dt);
  const sink = s.gentle ? GLIDE_GENTLE.SINK : GLIDE.SINK;
  const growth = s.gentle ? GLIDE_GENTLE.SINK_GROWTH : GLIDE.SINK_GROWTH;
  s.distance = Math.min(1, s.time / (s.gentle ? GLIDE_GENTLE.JOURNEY : GLIDE.JOURNEY));
  s.altitude = Math.max(0, s.altitude - (sink + growth * s.distance) * dt);
  if (s.distance >= 1) {
    s.outcome = "home";
    s.score = Math.min(GLIDE.MAX_SCORE, s.score + GLIDE.HOME_BONUS);
    events.push("home");
  } else if (s.altitude <= 0) {
    s.outcome = "resting";
    events.push("resting");
  }
  return events;
}
