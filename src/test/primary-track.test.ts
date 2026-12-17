import { describe, expect, it } from "vitest";
import {
  CHAPTERS,
  UNIT_COUNT,
  PATH_LENGTH,
  chapterFor,
  chaptersOf,
  foundWords,
  sectionOf,
  trackOf,
} from "@/lib/quest-path";
import { AGE_BANDS, needsParent } from "@/lib/quest-rules";
import { PRIMARY_DECKS, SOUNDS } from "@/data/primarySeed";
import { SEED_DECKS, SEED_EXTRAS } from "@/data/vocabSeed";
import {
  PHONICS,
  SOUND_SETS,
  STORY_PASS,
  glossKey,
  soundOpen,
  soundPassed,
  soundRound,
  soundScore,
  storyScore,
  taughtBy,
} from "@/lib/phonics";
import { spoken } from "@/lib/feedback";
describe("Primary track", () => {
  it("keeps each track's chapters apart", () => {
    expect(chaptersOf("primary").map((c) => c.id)).toEqual([
      "p-my-day",
      "p-animals",
      "p-feelings",
      "p-food",
      "p-hongkong",
      "p-weather",
    ]);
    expect(chaptersOf("secondary")).toHaveLength(4 + 2 * UNIT_COUNT);
    expect(trackOf(null)).toBe("secondary");
    expect(trackOf("primary")).toBe("primary");
    expect(sectionOf(chaptersOf("primary")[1]!)).toBe(2);
    for (const c of CHAPTERS) expect(c.steps).toHaveLength(PATH_LENGTH);
  });
  it("shows a learner only the words found on their own track", () => {
    const bank = CHAPTERS.flatMap((c) =>
      Array.from({ length: c.size }, (_, i) => ({ id: `${c.id}-${i}`, word_set_id: c.id, position: i + 1 })),
    );
    const done = [chaptersOf("primary")[0]!.steps[0]!.id, chaptersOf("secondary")[0]!.steps[0]!.id];
    expect(foundWords(bank, done, "primary").map((w) => w.word_set_id)).toEqual(["p-my-day", "p-my-day", "p-my-day"]);
    expect(foundWords(bank, done, "secondary").every((w) => w.word_set_id === "digital-world")).toBe(true);
    expect(foundWords(bank, done)).toHaveLength(6);
  });
  it("opens a track where the learner left it", () => {
    const [first, second] = chaptersOf("primary");
    expect(chapterFor("primary", [])).toBe(first);
    expect(chapterFor("primary", [second!.steps[0]!.id])).toBe(second);
    expect(chapterFor("primary", first!.steps.map((s) => s.id))).toBe(second);
  });
  it("asks for a parent's approval for every learner under 13", () => {
    for (const age of AGE_BANDS.primary) expect(needsParent(age)).toBe(true);
    expect(needsParent("12")).toBe(true);
    expect(needsParent("13-15")).toBe(false);
    expect(needsParent("16-18")).toBe(false);
  });
});
describe("Sound guides", () => {
  it("gives every word a British sound guide and a plain say-it spelling", () => {
    const secondary = [...SEED_DECKS.flatMap((d) => d.words.map((w) => w.id)), ...SEED_EXTRAS.map((w) => w.id)];
    for (const id of secondary) {
      expect(SOUNDS[id], id).toBeDefined();
      expect(SOUNDS[id]![1], id).toMatch(/[A-Z]{2,}/);
    }
    for (const deck of PRIMARY_DECKS) {
      expect(deck.words).toHaveLength(10);
      expect(new Set(deck.words.map((w) => w.id)).size, deck.id).toBe(10);
      for (const w of deck.words) {
        expect(w.ipa.length, w.id).toBeGreaterThan(1);
        expect(w.say, w.id).toMatch(/[A-Z]{2,}/);
        expect(w.picture, w.id).not.toBe("");
        expect(w.example.toLowerCase(), w.id).toContain(w.word);
        expect(w.clozeSentence, w.id).toContain("____");
        expect(w.synonyms.length, w.id).toBeGreaterThan(0);
      }
    }
  });
  it("reads a gap aloud as “blank”", () => {
    expect(spoken("Please be ____ in the library.")).toBe("Please be blank in the library.");
  });
});
describe("Sound quizzes", () => {
  it("asks ten questions with three choices and one right answer", () => {
    for (const set of SOUND_SETS) {
      const round = soundRound(set.id);
      expect(round).toHaveLength(PHONICS.ROUND);
      for (const q of round) {
        expect(q.options).toHaveLength(PHONICS.OPTIONS);
        expect(new Set(q.options).size).toBe(PHONICS.OPTIONS);
        expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
        if (q.kind === "blend") for (const o of q.options) expect(q.pictures[o]).toBeTruthy();
      }
    }
  });
  it("builds every word only from sounds already taught, in the British order", () => {
    expect(SOUND_SETS[0]!.sounds).toEqual(["s", "a", "t", "p", "i", "n"]);
    SOUND_SETS.forEach((set, i) => {
      const taught = taughtBy(i);
      for (const [word, split] of set.words) {
        expect(split.replace(/-/g, "")).toBe(word);
        for (const sound of split.split("-")) expect(taught, `${word}: ${sound}`).toContain(sound);
      }
    });
  });
  it("finishes a set at seven right and opens the next one only then", () => {
    const id = SOUND_SETS[0]!.id;
    const right = soundRound(id).map((q) => q.answer);
    expect(soundScore(id, right)).toBe(10);
    expect(soundScore(id, right.map((a, i) => (i < 3 ? "x" : a)))).toBe(7);
    expect(soundPassed(7)).toBe(true);
    expect(soundPassed(6)).toBe(false);
    expect(soundOpen(0, [])).toBe(true);
    expect(soundOpen(1, [])).toBe(false);
    expect(soundOpen(1, [id])).toBe(true);
    expect(soundOpen(99, [id])).toBe(false);
  });
});
describe("Stories", () => {
  it("counts a story as read at two right answers", () => {
    const qs = [0, 1, 2].map((answer) => ({ q: "?", options: ["a", "b", "c"], answer }));
    expect(storyScore(qs, [0, 1, 2])).toBe(3);
    expect(storyScore(qs, [0, 1, 0])).toBe(STORY_PASS);
    expect(storyScore(qs, [1, 1, 0])).toBeLessThan(STORY_PASS);
  });
  it("finds a tapped word's meaning whatever its punctuation", () => {
    expect(glossKey("“Quick,")).toBe("quick");
    expect(glossKey("Grandpa’s")).toBe("grandpa");
    expect(glossKey("up!")).toBe("up");
    expect(glossKey("—")).toBe("");
  });
});
