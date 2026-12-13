import { describe, it, expect } from "vitest";
import {
  canPlay,
  climbPosition,
  nextStep,
  standingStone,
  stepWords,
  wordsFound,
  PATH_STEPS,
  SECTION_WORDS,
} from "@/lib/quest-path";
import { mulberry32, makeQuestion } from "@/game/sim/questions";
import { createRunner, currentGate, stepRunner, RUNNER } from "@/game/sim/runner";
import { answerGlide, createGlide, stepGlide, GLIDE } from "@/game/sim/glide";
const words = ["privacy", "device", "online", "digital", "network"].map((word) => ({
  word,
  meaning: `meaning of ${word}`,
}));
const DT = 1 / 60;
describe("staircase path", () => {
  const ids = PATH_STEPS.map((s) => s.id);
  it("moves the figure up one stone for each step finished in order", () => {
    expect(climbPosition([])).toBe(0);
    expect(climbPosition(ids.slice(0, 1))).toBe(1);
    expect(climbPosition(ids.slice(0, 2))).toBe(2);
    expect(climbPosition(ids)).toBe(PATH_STEPS.length);
  });
  it("does not skip a stone when a later step is finished first", () => {
    expect(climbPosition([ids[2]!])).toBe(0);
    expect(nextStep([ids[0]!, ids[2]!])?.id).toBe(ids[1]);
  });
  it("lets a learner replay any stone already passed and the next one, but none beyond", () => {
    expect([0, 1, 2, 3].map((i) => canPlay(i, 2))).toEqual([true, true, true, false]);
    expect(canPlay(0, 0)).toBe(true);
    expect(canPlay(1, 0)).toBe(false);
    expect(canPlay(PATH_STEPS.length, PATH_STEPS.length)).toBe(false);
  });
  it("reveals new words three at a time, never the whole set at once", () => {
    for (const step of PATH_STEPS.filter((s) => s.kind === "meet"))
      expect(step.words[1] - step.words[0]).toBe(3);
    expect(wordsFound(0)).toBe(0);
    expect(wordsFound(1)).toBe(3);
    expect(wordsFound(2)).toBe(6);
    expect(wordsFound(PATH_STEPS.length)).toBe(SECTION_WORDS);
  });
  it("only practises words that an earlier stone has already revealed", () => {
    PATH_STEPS.forEach((step, i) => {
      if (step.kind !== "meet") expect(step.words[1]).toBeLessThanOrEqual(wordsFound(i));
      else expect(step.words[0]).toBe(wordsFound(i));
    });
  });
  it("keeps writing off the staircase, so it is never needed to climb", () => {
    expect(PATH_STEPS.some((s) => /writ|email|revision/i.test(s.id + s.title))).toBe(false);
  });
  it("stands the figure on the stone of a revisited step", () => {
    expect(standingStone(4, 4)).toBe(4);
    expect(standingStone(0, 4)).toBe(1);
    expect(standingStone(3, 4)).toBe(4);
  });
});
describe("word game questions", () => {
  it("offers three different words with the matching one marked as the answer", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 50; i++) {
      const q = makeQuestion(words, rng);
      expect(new Set(q.options).size).toBe(3);
      expect(q.prompt).toBe(`meaning of ${q.options[q.answer]}`);
    }
  });
});
describe("Word Gem Runner", () => {
  function run(choose: (answer: number) => number) {
    const rng = mulberry32(3);
    const s = createRunner(words, rng);
    for (let i = 0; i < 80 * 60 && !s.over; i++) {
      const gate = currentGate(s);
      if (gate) s.lane = choose(gate.answer);
      stepRunner(s, DT, words, rng);
    }
    return s;
  }
  it("ends after 60 seconds and scores every gem in the matching lane", () => {
    const s = run((answer) => answer);
    expect(s.over).toBe(true);
    expect(s.correct).toBe(s.answered);
    expect(s.correct).toBeGreaterThanOrEqual(10);
    expect(s.score).toBeGreaterThan(s.correct * RUNNER.GEM);
    expect(s.score).toBeLessThanOrEqual(RUNNER.MAX_SCORE);
  });
  it("scores nothing and keeps no streak in the wrong lane", () => {
    const s = run((answer) => (answer + 1) % 3);
    expect(s.answered).toBeGreaterThan(0);
    expect(s.score).toBe(0);
    expect(s.streak).toBe(0);
  });
});
describe("Skyward Glide", () => {
  it("lets the bird come down to rest when no answers lift it", () => {
    const s = createGlide(words, mulberry32(5));
    while (s.outcome === "flying") stepGlide(s, DT);
    expect(s.outcome).toBe("resting");
    expect(s.distance).toBeLessThan(1);
  });
  it("brings the bird home with a bonus when answers keep coming", () => {
    const rng = mulberry32(5);
    const s = createGlide(words, rng);
    for (let i = 0; s.outcome === "flying"; i++) {
      if (i % (4 * 60) === 0) answerGlide(s, s.question.answer, words, rng);
      stepGlide(s, DT);
    }
    expect(s.outcome).toBe("home");
    expect(s.score).toBe(s.correct * GLIDE.POINTS + GLIDE.HOME_BONUS);
  });
  it("lifts on a right answer and dips on a wrong one", () => {
    const rng = mulberry32(9);
    const s = createGlide(words, rng);
    const start = s.altitude;
    expect(answerGlide(s, s.question.answer, words, rng)).toBe("lift");
    expect(s.altitude).toBeCloseTo(start + GLIDE.LIFT);
    const high = s.altitude;
    expect(answerGlide(s, (s.question.answer + 1) % 3, words, rng)).toBe("dip");
    expect(s.altitude).toBeCloseTo(high - GLIDE.DIP);
  });
});
