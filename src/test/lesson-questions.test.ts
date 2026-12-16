import { describe, expect, it } from "vitest";
import {
  jumbleSentence,
  lessonExtras,
  orderMatches,
  speakingPauseUntil,
  speakingPaused,
  speechMatches,
} from "@/lib/lessonQuestions";
import { buildSession, countsForMemory, evidenceOf, rightAnswer } from "@/lib/sessionBuilder";

const words = [{ id: "a" }, { id: "b" }, { id: "c" }];
const word = {
  id: "a",
  word: "brave",
  meaning: "ready to face something difficult",
  example: "The brave child helped her friend.",
  synonyms: [],
  antonyms: [],
};

describe("mixed English lessons", () => {
  it("adds listening, sentence building and speaking using only stone words", () => {
    expect(lessonExtras(words, 0, "primary")).toEqual([
      { id: "a", mode: "listen" },
      { id: "b", mode: "order" },
      { id: "c", mode: "speak" },
    ]);
    expect(lessonExtras(words, 8, "secondary")[0]).toEqual({ id: "a", mode: "dictation" });
  });
  it("jumbles a sentence without losing or changing a tile", () => {
    const tiles = jumbleSentence(word.example, 4);
    expect(tiles).not.toEqual(word.example.split(" "));
    expect([...tiles].sort()).toEqual([...word.example.split(" ")].sort());
    expect(orderMatches(tiles.join(" "), word.example)).toBe(false);
    expect(orderMatches(word.example.toUpperCase(), word.example)).toBe(true);
  });
  it("accepts a whole spoken word or sentence, not a substring", () => {
    expect(speechMatches("Brave", "brave")).toBe(true);
    expect(speechMatches("I am brave", "brave")).toBe(true);
    expect(speechMatches("bravery", "brave")).toBe(false);
    expect(speechMatches(word.example, word.example)).toBe(true);
  });
  it("expires the speaking pause after fifteen minutes", () => {
    const now = Date.UTC(2026, 11, 16, 6);
    const until = speakingPauseUntil(now);
    expect(speakingPaused(until, now + 14 * 60_000)).toBe(true);
    expect(speakingPaused(until, now + 15 * 60_000)).toBe(false);
  });
  it("enriches review only when asked and keeps speaking and ordering off the memory schedule", () => {
    const candidates = words.map((x) => ({ ...x, memory: null }));
    expect(buildSession(candidates, 0)).toHaveLength(2);
    const enriched = buildSession(candidates, 0, { enrich: true });
    expect(enriched.map((q) => q.mode)).toEqual(["recognition", "recognition", "dictation", "order"]);
    expect(countsForMemory("speak")).toBe(false);
    expect(countsForMemory("order")).toBe(false);
    expect(countsForMemory("dictation")).toBe(true);
    expect(evidenceOf("dictation", false)).toBe("recall");
    expect(rightAnswer(word, "order", word.example)).toBe(true);
    expect(rightAnswer(word, "speak", "brave")).toBe(true);
  });
});
