import { describe, it, expect } from "vitest";
import {
  canPlay,
  chapterOf,
  chaptersOf,
  climbPosition,
  findStep,
  foundWords,
  nextStep,
  nextUnit,
  unitComplete,
  unitOf,
  unitsOf,
  standingStone,
  stepWords,
  wordsFound,
  CHAPTERS,
  PATH_LENGTH,
  STEP_IDS,
} from "@/lib/quest-path";
import { practised } from "@/game/sim/questions";
import { mulberry32, makeQuestion } from "@/game/sim/questions";
import { createRunner, currentGate, stepRunner, RUNNER } from "@/game/sim/runner";
import { answerGlide, createGlide, stepGlide, GLIDE } from "@/game/sim/glide";
const words = ["privacy", "device", "online", "digital", "network"].map((word) => ({
  word,
  meaning: `meaning of ${word}`,
}));
const DT = 1 / 60;
describe("staircase path", () => {
  const first = CHAPTERS[0]!;
  const ids = first.steps.map((s) => s.id);
  it("moves the figure up one stone for each step finished in order", () => {
    expect(climbPosition([], first)).toBe(0);
    expect(climbPosition(ids.slice(0, 1), first)).toBe(1);
    expect(climbPosition(ids.slice(0, 2), first)).toBe(2);
    expect(climbPosition(ids, first)).toBe(PATH_LENGTH);
  });
  it("does not skip a stone when a later step is finished first", () => {
    expect(climbPosition([ids[2]!], first)).toBe(0);
    expect(nextStep([ids[0]!, ids[2]!], first)?.id).toBe(ids[1]);
  });
  it("lets a learner replay any stone already passed and the next one, but none beyond", () => {
    expect([0, 1, 2, 3].map((i) => canPlay(i, 2))).toEqual([true, true, true, false]);
    expect(canPlay(0, 0)).toBe(true);
    expect(canPlay(1, 0)).toBe(false);
    expect(canPlay(PATH_LENGTH, PATH_LENGTH)).toBe(false);
  });
  it("keeps the first chapter's stones exactly as learners have already climbed them", () => {
    expect(ids).toEqual([
      "dw:meet-1",
      "dw:meet-2",
      "dw:match-1",
      "dw:blank-1",
      "dw:meet-3",
      "dw:meet-4",
      "dw:match-2",
      "dw:blank-2",
      "dw:spell-1",
      "dw:spell-2",
    ]);
    expect(wordsFound(1, first)).toBe(3);
    expect(wordsFound(2, first)).toBe(6);
    expect(wordsFound(PATH_LENGTH, first)).toBe(12);
  });
  it("has four themed chapters and then the Level A units, each with its own stone names", () => {
    expect(chaptersOf("secondary").slice(0, 4).map((c) => c.id)).toEqual([
      "digital-world",
      "school-community",
      "everyday-transactions",
      "expressing-opinions",
    ]);
    for (const c of CHAPTERS) expect(c.steps).toHaveLength(PATH_LENGTH);
    expect(new Set(STEP_IDS).size).toBe(CHAPTERS.length * PATH_LENGTH);
    expect(chapterOf("expressing-opinions").title).toBe("Expressing opinions");
    expect(chapterOf("nowhere")).toBe(first);
    expect(chapterOf(null)).toBe(first);
    expect(findStep("et:match-2")).toMatchObject({
      index: 6,
      chapter: { id: "everyday-transactions" },
    });
    expect(findStep("dw:nothing")).toBeNull();
  });
  it("reveals new words two or three at a time, never the whole set at once", () => {
    for (const c of CHAPTERS) {
      for (const step of c.steps.filter((s) => s.kind === "meet")) {
        expect(step.words[1] - step.words[0]).toBeGreaterThanOrEqual(2);
        expect(step.words[1] - step.words[0]).toBeLessThanOrEqual(3);
      }
      expect(wordsFound(0, c)).toBe(0);
      expect(wordsFound(PATH_LENGTH, c)).toBe(c.size);
    }
  });
  it("only practises words that an earlier stone has already revealed", () => {
    for (const c of CHAPTERS)
      c.steps.forEach((step, i) => {
        if (step.kind !== "meet") expect(step.words[1]).toBeLessThanOrEqual(wordsFound(i, c));
        else expect(step.words[0]).toBe(wordsFound(i, c));
        expect(step.kind === "match" ? step.goal : undefined).toBe(
          step.kind === "match" ? (i < 5 ? 10 : 14) : undefined,
        );
      });
  });
  it("counts a chapter's stones on their own and keeps hidden words hidden across chapters", () => {
    const second = CHAPTERS[1]!;
    const bank = CHAPTERS.flatMap((c) =>
      Array.from({ length: c.size }, (_, i) => ({
        id: `${c.id}-${i}`,
        word_set_id: c.id,
        position: c.size - i,
      })),
    );
    const done = [ids[0]!, second.steps[0]!.id, second.steps[1]!.id];
    expect(climbPosition(done, first)).toBe(1);
    expect(climbPosition(done, second)).toBe(2);
    expect(climbPosition(done, CHAPTERS[2]!)).toBe(0);
    const found = foundWords(bank, done);
    expect(found.filter((w) => w.word_set_id === first.id)).toHaveLength(3);
    expect(found.filter((w) => w.word_set_id === second.id)).toHaveLength(6);
    expect(found).toHaveLength(9);
    expect(found.map((w) => w.position).slice(0, 3)).toEqual([1, 2, 3]);
    expect(stepWords(4, bank, second).map((w) => w.position)).toEqual([7, 8, 9]);
  });
  it("keeps writing off the staircase, so it is never needed to climb", () => {
    for (const c of CHAPTERS)
      expect(c.steps.some((s) => /writ|email|revision/i.test(s.id + s.title))).toBe(false);
  });
  it("stands the figure on the stone of a revisited step", () => {
    expect(standingStone(4, 4)).toBe(4);
    expect(standingStone(0, 4)).toBe(1);
    expect(standingStone(3, 4)).toBe(4);
  });
});
describe("chapter units", () => {
  const first = CHAPTERS[0]!;
  const ids = first.steps.map((s) => s.id);
  it("splits every chapter into three named units of 3-4 stones", () => {
    const all: string[] = [];
    for (const c of CHAPTERS) {
      const list = unitsOf(c);
      all.push(...list.map((u) => u.id));
      expect(list).toHaveLength(3);
      expect(list.flatMap((u) => u.steps)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const u of list) {
        expect(u.title.length).toBeGreaterThan(2);
        expect(u.blurb.length).toBeGreaterThan(10);
        expect(u.steps.length).toBeGreaterThanOrEqual(3);
        expect(u.steps.length).toBeLessThanOrEqual(4);
        expect(u.steps.every((i) => unitOf(c, i).id === u.id)).toBe(true);
      }
    }
    expect(new Set(all).size).toBe(3 * CHAPTERS.length);
  });
  it("completes a unit only when all of its stones are done, and gates the next on it", () => {
    const [u1, u2, u3] = unitsOf(first);
    expect(unitComplete(u1!, [], first)).toBe(false);
    expect(unitComplete(u1!, ids.slice(0, 3), first)).toBe(false);
    expect(unitComplete(u1!, ids.slice(0, 4), first)).toBe(true);
    expect(unitComplete(u3!, ids, first)).toBe(true);
    expect(nextUnit([], first)?.id).toBe(u1!.id);
    expect(nextUnit(ids.slice(0, 5), first)?.id).toBe(u2!.id);
    expect(nextUnit(ids, first)).toBeNull();
  });
  it("ends every unit at a checkpoint stone, not a new-words stone", () => {
    for (const c of CHAPTERS)
      for (const u of unitsOf(c)) {
        const last = c.steps[u.steps[u.steps.length - 1]!];
        expect(last!.kind).not.toBe("meet");
      }
  });
});
describe("word games and the word memory", () => {
  it("reports each practised word once, right only if it was right every time", () => {
    const bank = [
      { id: "a", word: "privacy" },
      { id: "b", word: "device" },
    ];
    expect(
      practised(
        [
          { word: "privacy", ok: true },
          { word: "device", ok: true },
          { word: "privacy", ok: false },
          { word: "unknown", ok: true },
        ],
        bank,
      ),
    ).toEqual([
      { id: "a", ok: false },
      { id: "b", ok: true },
    ]);
  });
});
describe("word game questions", () => {
  it("offers three or four different words with the matching one marked as the answer", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 50; i++) {
      const q = makeQuestion(words, rng);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.prompt).toBe(`meaning of ${q.options[q.answer]}`);
    }
  });
  it("draws wrong options from the whole bank, varying between rounds", () => {
    const rng = mulberry32(11);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const q = makeQuestion(words, rng);
      for (const [n, word] of q.options.entries()) {
        if (n !== q.answer) {
          seen.add(word);
          expect(words.some((w) => w.word === word)).toBe(true);
        }
      }
    }
    // A bank of five yields far more than three possible distractors over 40 rounds.
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
  it("never asks for the avoided word as the answer", () => {
    const rng = mulberry32(13);
    for (let i = 0; i < 20; i++) {
      const q = makeQuestion(words, rng, "privacy");
      expect(q.options[q.answer]).not.toBe("privacy");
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
