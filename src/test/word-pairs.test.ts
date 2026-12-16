import { describe, it, expect } from "vitest";
import { PAIRS, pairKinds, pairMatches, pairPlan, pairQuestion } from "@/lib/wordPairs";
import {
  SESSION,
  buildSession,
  countsForMemory,
  rightAnswer,
  withRevisit,
} from "@/lib/sessionBuilder";
import { GUIDES, angelLine, guideFor, guideLine, type Moment } from "@/lib/guides";
import { SEED_DECKS } from "@/data/vocabSeed";
const word = (id: string, synonyms: string[], antonyms: string[] = []) => ({
  id,
  word: id,
  meaning: `meaning of ${id}`,
  synonyms,
  antonyms,
});
const valid = word("valid", ["sound", "reasonable"], ["invalid"]);
const receipt = word("receipt", ["proof of purchase"]);
const justify = word("justify", ["defend", "support"]);
const advocate = word("advocate", ["support", "promote"], ["oppose"]);
const pool = [valid, receipt, justify, advocate, word("clarify", ["explain"], ["confuse"])];
describe("closest-word and opposite questions", () => {
  it("asks for an opposite only when the word has one", () => {
    expect(pairKinds(valid)).toEqual(["synonym", "antonym"]);
    expect(pairKinds(receipt)).toEqual(["synonym"]);
    // Words with an opposite take turns, starting with the opposite; the rest get closest words.
    expect(pairPlan([receipt, valid, justify, advocate]).map((q) => q.pair)).toEqual([
      "synonym",
      "antonym",
      "synonym",
      "synonym",
    ]);
    expect(pairPlan([word("x", [])])).toEqual([]);
  });
  it("accepts any listed synonym for a closest-word question, and only opposites for an opposite", () => {
    expect(pairMatches(valid, "synonym", " Reasonable ")).toBe(true);
    expect(pairMatches(valid, "synonym", "invalid")).toBe(false);
    expect(pairMatches(valid, "antonym", "invalid")).toBe(true);
    expect(pairMatches(valid, "antonym", "sound")).toBe(false);
  });
  it("offers exactly one right choice, with the word's opposite as a trap", () => {
    for (let seed = 0; seed < 8; seed++) {
      const q = pairQuestion(valid, "synonym", pool, seed)!;
      expect(q.choices.length).toBeLessThanOrEqual(PAIRS.OPTIONS);
      expect(q.choices.filter((c) => pairMatches(valid, "synonym", c))).toEqual([q.answer]);
      expect(q.choices).toContain("invalid");
      expect(new Set(q.choices).size).toBe(q.choices.length);
    }
    const opposite = pairQuestion(valid, "antonym", pool, 0)!;
    expect(opposite.answer).toBe("invalid");
    expect(opposite.choices.filter((c) => pairMatches(valid, "antonym", c))).toEqual(["invalid"]);
  });
  it("never offers another correct synonym as a wrong choice when words share one", () => {
    // "support" is close to both justify and advocate.
    for (let seed = 0; seed < 8; seed++) {
      const q = pairQuestion(justify, "synonym", pool, seed)!;
      expect(q.choices.filter((c) => pairMatches(justify, "synonym", c))).toHaveLength(1);
    }
  });
  it("gives every seeded word a pair question with one right answer", () => {
    for (const deck of SEED_DECKS) {
      const plan = pairPlan(deck.words);
      expect(plan).toHaveLength(deck.words.length);
      plan.forEach(({ w, pair }, i) => {
        const q = pairQuestion(w, pair, deck.words, i)!;
        expect(q.choices.length).toBeGreaterThanOrEqual(3);
        expect(q.choices.filter((c) => pairMatches(w, pair, c))).toEqual([q.answer]);
      });
    }
  });
});
describe("pair questions in a review session", () => {
  const now = Date.UTC(2026, 11, 14);
  const memory = {
    halfLife: 1,
    reviewedAt: now - 3 * 86400000,
    strongDays: 0,
    lastStrongDay: null,
    recallMs: 0,
    recallCount: 0,
    attempts: 1,
    misses: 0,
    lastCorrect: true,
  };
  const candidates = [valid, receipt, justify].map((w) => ({
    id: w.id,
    memory,
    pairs: pairKinds(w),
  }));
  it("adds at most two, for different words, after the word itself", () => {
    const queue = buildSession(candidates, now);
    const pairs = queue.filter((q) => q.mode === "synonym" || q.mode === "antonym");
    expect(pairs).toHaveLength(SESSION.PAIRS);
    expect(new Set(pairs.map((q) => q.id)).size).toBe(2);
    expect(pairs.map((q) => q.mode).sort()).toEqual(["antonym", "synonym"]);
    for (const p of pairs) {
      const own = queue.findIndex((q) => q.id === p.id && q.mode !== p.mode);
      expect(own).toBeGreaterThanOrEqual(0);
      expect(own).toBeLessThan(queue.indexOf(p));
    }
  });
  it("adds none when no word has pair data", () => {
    const plain = candidates.map(({ id, memory }) => ({ id, memory }));
    expect(buildSession(plain, now)).toHaveLength(3);
  });
  it("never changes a word's schedule: no revisit after a miss and no memory evidence", () => {
    const queue = buildSession(candidates, now);
    const at = queue.findIndex((q) => q.mode === "antonym");
    expect(withRevisit(queue, at)).toEqual(queue);
    expect(countsForMemory("synonym")).toBe(false);
    expect(countsForMemory("antonym")).toBe(false);
    expect(countsForMemory("recall")).toBe(true);
  });
  it("checks each answer the way the word was asked", () => {
    expect(rightAnswer(valid, "antonym", "invalid")).toBe(true);
    expect(rightAnswer(valid, "synonym", "invalid")).toBe(false);
    expect(rightAnswer(valid, "recognition", "meaning of valid")).toBe(true);
    expect(rightAnswer(valid, "recall", "valid")).toBe(true);
  });
});
describe("guides and the angel", () => {
  it("sends Shaz to meaning questions and Jehanne to production questions", () => {
    for (const ask of ["meaning", "recognition", "synonym", "antonym", "meet", "listen"])
      expect(guideFor(ask)).toBe("shaz");
    for (const ask of ["recall", "use", "spelling", "blank", "speak", "order"]) expect(guideFor(ask)).toBe("jehanne");
  });
  it("keeps every line short", () => {
    const moments: Moment[] = ["start", "right", "wrong", "noted", "retry", "hint"];
    for (const id of Object.keys(GUIDES) as (keyof typeof GUIDES)[])
      for (const m of moments)
        for (let n = 0; n < 4; n++)
          expect(guideLine(id, m, n).split(" ").length).toBeLessThanOrEqual(8);
    expect(guideLine("jehanne", "right", 0, 4)).toBe("4 in a row!");
  });
  it("marks a finished section differently from a single stone", () => {
    expect(angelLine("section", 2).title).toBe("Section 2 complete!");
    expect(angelLine("stone").title).not.toBe(angelLine("replay").title);
  });
});
