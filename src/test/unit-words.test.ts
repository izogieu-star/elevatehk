import { describe, expect, it } from "vitest";
import { UNIT_DECKS, unitSql } from "@/data/unitSeed";
import { SEED_DECKS, SEED_EXTRAS } from "@/data/vocabSeed";
import { CHAPTERS, UNIT_COUNT, chapterWords, chaptersOf, foundWords, wordsFound, PATH_LENGTH } from "@/lib/quest-path";
import { pairPlan, pairQuestion, pairMatches } from "@/lib/wordPairs";
import { makeQuestion, mulberry32 } from "@/game/sim/questions";
import { RUNNER, createRunner } from "@/game/sim/runner";
import { createCargo } from "@/game/sim/cargo";

const words = UNIT_DECKS.flatMap((d) => d.words);
const rows = UNIT_DECKS.flatMap((d) =>
  d.words.map((w, i) => ({ ...w, word_set_id: d.id, position: i + 1, part: w.pos, meaning: w.definition })),
);
describe("Level A units", () => {
  it("adds fifteen units of two chapters to Secondary, matching the seeded decks", () => {
    const units = chaptersOf("secondary").filter((c) => c.id.startsWith("unit-"));
    expect(units).toHaveLength(2 * UNIT_COUNT);
    expect(units.map((c) => c.id)).toEqual(UNIT_DECKS.map((d) => d.id));
    for (const c of units) {
      const deck = UNIT_DECKS.find((d) => d.id === c.id)!;
      expect(deck.words.length, c.id).toBe(c.size);
      expect(wordsFound(PATH_LENGTH, c), c.id).toBe(c.size);
      // Every word of the chapter is met on some stone.
      expect(chapterWords(rows, c)).toHaveLength(c.size);
    }
  });
  it("holds 297 distinct words, none already taught in a themed chapter", () => {
    expect(words).toHaveLength(297);
    expect(new Set(words.map((w) => w.id)).size).toBe(297);
    expect(new Set(words.map((w) => w.word)).size).toBe(297);
    const taught = new Set(SEED_DECKS.flatMap((d) => d.words.map((w) => w.word)));
    for (const id of SEED_EXTRAS.map((e) => e.id)) taught.add(id);
    for (const w of words) expect(taught.has(w.word), w.word).toBe(false);
  });
  it("gives every word a full entry with a British sound guide", () => {
    for (const w of words) {
      expect(["noun", "verb", "adjective", "adverb"], w.word).toContain(w.pos);
      expect(w.gloss, w.word).toMatch(/[\u4e00-\u9fff]/);
      expect(w.definition.length, w.word).toBeGreaterThan(5);
      expect(w.example.toLowerCase(), w.word).toContain(w.word);
      expect(w.clozeSentence, w.word).toMatch(/_{4}/);
      expect(w.clozeSentence.toLowerCase(), w.word).not.toContain(w.word);
      expect(w.synonyms.length, w.word).toBeGreaterThan(0);
      expect(w.synonyms, w.word).not.toContain(w.word);
      expect(w.antonyms, w.word).not.toContain(w.word);
      expect(w.ipa, w.word).not.toContain("/");
      expect(w.ipa.length, w.word).toBeGreaterThan(1);
      expect(w.ipa.length, w.word).toBeLessThanOrEqual(60);
      expect(w.say, w.word).toMatch(/[A-Z]{2,}/);
      expect([1, 2, 3], w.word).toContain(w.difficulty);
    }
  });
  it("gives every word a pair question with one right answer", () => {
    for (const deck of UNIT_DECKS) {
      const plan = pairPlan(deck.words);
      expect(plan).toHaveLength(deck.words.length);
      plan.forEach(({ w, pair }, i) => {
        const q = pairQuestion(w, pair, deck.words, i)!;
        expect(q.choices.length).toBeGreaterThanOrEqual(3);
        expect(q.choices.filter((c) => pairMatches(w, pair, c))).toEqual([q.answer]);
      });
    }
  });
  it("loads without replacing anything, and the same way every time", () => {
    const sql = unitSql();
    expect(unitSql()).toEqual(sql);
    expect(sql).toHaveLength(2);
    for (const statement of sql) expect(statement).toContain("ON CONFLICT (id) DO NOTHING");
  });
  it("feeds the games only once a unit's words are uncovered", () => {
    const first = CHAPTERS.find((c) => c.id === "unit-1a")!;
    expect(foundWords(rows, [], "secondary")).toHaveLength(0);
    const found = foundWords(rows, [first.steps[0]!.id, first.steps[1]!.id], "secondary");
    expect(found.map((w) => w.word)).toEqual(["apparel", "besiege", "compress", "denounce", "dispatch", "douse"]);
    // Cargo Sort takes the nouns, verbs and adjectives and leaves any adverb ashore.
    const all = foundWords(rows, CHAPTERS.flatMap((c) => c.steps.map((s) => s.id)), "secondary");
    expect(all).toHaveLength(297);
    const cargo = createCargo(all, mulberry32(3));
    expect(cargo.words.some((w) => w.word === "expressly")).toBe(false);
    expect(cargo.words).toHaveLength(296);
  });
});
describe("Word Gem Runner lanes", () => {
  const bank = words.slice(0, 12).map((w) => ({ word: w.word, meaning: w.definition }));
  it("puts exactly one word on each of the three gems", () => {
    const s = createRunner(bank, mulberry32(7));
    for (const gate of s.gates) {
      expect(gate.options).toHaveLength(RUNNER.LANES);
      expect(gate.answer).toBeGreaterThanOrEqual(0);
      expect(gate.answer).toBeLessThan(RUNNER.LANES);
    }
  });
  it("still offers four choices to games that have room for them", () => {
    expect(makeQuestion(bank, mulberry32(7)).options).toHaveLength(4);
  });
});
