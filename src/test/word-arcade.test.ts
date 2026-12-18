import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/game/sim/questions";
import { gamesForTrack, scoreCap } from "@/game/registry";
import { SEED_DECKS } from "@/data/vocabSeed";
import { UNIT_DECKS } from "@/data/unitSeed";
import {
  SIZES,
  TIDE,
  createTide,
  sizeOf,
  stepTide,
  submitTide,
  tidePoints,
  typeLetter,
  type TideState,
  type TideStem,
} from "@/game/sim/tide";
import { tideBank } from "@/game/sim/tide-bank";
import {
  GRAB,
  createGrab,
  grabWords,
  hintGrab,
  placeTile,
  spelled,
  stepGrab,
  takeBack,
  typeTile,
} from "@/game/sim/grab";
import { SCALE, createScale, moveCard, stepScale, submitScale } from "@/game/sim/scale";
import { SCALE_SETS } from "@/game/sim/scale-bank";
import { ROOTS, chooseRoot, createRoots, makeRootQuestion, rootChoices, stepRoots } from "@/game/sim/roots";
import { ROOT_BANK } from "@/game/sim/roots-bank";
import { TWINS, circle, createTwins, makeTwins, stepTwins, twinShape, twinWords } from "@/game/sim/twins";

const rng = () => mulberry32(11);
const staircase = new Set(
  [...SEED_DECKS, ...UNIT_DECKS].flatMap((d) => d.words.map((w) => w.word.toLowerCase())),
);
const stem = (s: string, level: number, words: string[]): TideStem => ({
  stem: s,
  level,
  words: new Set(words),
});
const enter = (s: TideState, word: string) => {
  s.typed = "";
  for (const letter of word.slice(s.stem.stem.length)) typeLetter(s, letter);
  return submitTide(s);
};

describe("the five word games in the games hall", () => {
  it("offers all five on Secondary", () => {
    const ids = gamesForTrack("secondary").map((g) => g.id);
    for (const id of ["tide", "grab", "scale", "roots", "twins"]) expect(ids).toContain(id);
  });
  it("offers only Word Tide and Letter Grab of the five on Primary", () => {
    const ids = gamesForTrack("primary").map((g) => g.id);
    expect(ids).toContain("tide");
    expect(ids).toContain("grab");
    for (const id of ["scale", "roots", "twins"]) expect(ids).not.toContain(id);
  });
  it("lets the five save larger scores and leaves the older games at 1,000", () => {
    expect(scoreCap("tide")).toBe(20000);
    expect(scoreCap("twins")).toBe(20000);
    expect(scoreCap("mend")).toBe(1000);
    expect(scoreCap("runner")).toBe(1000);
  });
});

describe("Word Tide", () => {
  const bank = [
    stem("wi", 1, ["win", "wind", "wing", "wise", "wish", "winds", "winter", "willingly"]),
    stem("str", 3, ["straw", "street", "strong"]),
    stem("spl", 5, ["splash", "split"]),
  ];
  it("scores a real word by its length and files it under its ring", () => {
    const s = createTide([bank[0]!], rng());
    expect(enter(s, "willingly")).toBe("word");
    expect(s.score).toBe(tidePoints(9));
    expect(tidePoints(9)).toBe(170);
    expect(s.rings[sizeOf(9)]).toBe(1);
    expect(s.words).toBe(1);
  });
  it("refuses a repeat, a made-up word and a word that is too short", () => {
    const s = createTide([bank[0]!], rng());
    enter(s, "wind");
    expect(enter(s, "wind")).toBe("again");
    expect(enter(s, "wizzle")).toBe("unknown");
    expect(submitTide(s)).toBe("short");
    expect(s.words).toBe(1);
    expect(s.score).toBe(tidePoints(4));
  });
  it("holds three words per ring, gives a bonus for the third and refuses a fourth", () => {
    const s = createTide([bank[0]!], rng());
    enter(s, "win");
    enter(s, "wind");
    expect(enter(s, "wing")).toBe("word");
    expect(s.score).toBe(tidePoints(3) + 2 * tidePoints(4) + TIDE.RING_BONUS);
    expect(enter(s, "wise")).toBe("full");
    expect(s.words).toBe(3);
  });
  it("plays three rounds, each with a new stem and empty rings", () => {
    const s = createTide(bank, rng());
    const r = rng();
    enter(s, [...s.stem.words][0]!);
    const first = s.stem.stem;
    for (let i = 0; i < (TIDE.ROUND_TIME + TIDE.REST + 1) * 60; i++) stepTide(s, 1 / 60, r);
    expect(s.round).toBe(2);
    expect(s.stem.stem).not.toBe(first);
    expect(s.rings).toEqual(SIZES.map(() => 0));
    expect(s.words).toBe(1);
    for (let i = 0; i < 3 * (TIDE.ROUND_TIME + TIDE.REST) * 60; i++) stepTide(s, 1 / 60, r);
    expect(s.round).toBe(TIDE.ROUNDS);
    expect(s.outcome).toBe("ended");
    expect(enter(s, "win")).toBeNull();
  });
  it("keeps Primary rounds on the easiest stems whatever the level", () => {
    const s = createTide(bank, rng(), true);
    s.difficulty.level = 5;
    expect(s.stem.level).toBe(1);
  });
  it("has a word book with easy stems for Primary and no entry shorter than three letters", () => {
    const book = tideBank();
    expect(book.filter((b) => b.level === 1).length).toBeGreaterThanOrEqual(TIDE.ROUNDS);
    for (let level = 1; level <= 5; level++)
      expect(book.filter((b) => b.level === level).length).toBeGreaterThanOrEqual(TIDE.ROUNDS);
    for (const b of book) {
      expect(b.words.size).toBeGreaterThan(100);
      for (const w of b.words) {
        expect(w.startsWith(b.stem)).toBe(true);
        expect(w.length).toBeGreaterThanOrEqual(3);
      }
    }
    expect(book.find((b) => b.stem === "wi")?.words.has("window")).toBe(true);
  });
});

describe("Letter Grab", () => {
  const words = [
    { id: "a", word: "vast", meaning: "of very great size" },
    { id: "b", word: "cat", meaning: "a small pet that purrs" },
    { id: "c", word: "happy", meaning: "feeling glad" },
    { id: "d", word: "river", meaning: "a wide stream of water" },
    { id: "e", word: "ice cream", meaning: "a cold sweet food" },
    { id: "f", word: "extraordinary", meaning: "very unusual" },
  ];
  it("uses only single plain words, and shorter ones on Primary", () => {
    expect(grabWords(words).map((w) => w.word)).toEqual(["vast", "cat", "happy", "river"]);
    expect(grabWords([{ id: "x", word: "important", meaning: "" }], true)).toEqual([]);
  });
  it("deals the word's own letters in a jumbled order", () => {
    const s = createGrab(words, rng());
    expect([...s.tiles].sort().join("")).toBe([...s.word.word].sort().join(""));
    expect(s.tiles.join("")).not.toBe(s.word.word);
  });
  it("scores a word spelt in order, with more for a quick answer", () => {
    const s = createGrab(words, rng());
    let last: ReturnType<typeof typeTile> = null;
    for (const letter of s.word.word) last = typeTile(s, letter);
    expect(last).toBe("right");
    expect(s.solved).toBe(1);
    expect(s.score).toBe(GRAB.POINTS + GRAB.SPEED);
  });
  it("clears a wrong order for another try without ending the word", () => {
    const s = createGrab(words, rng());
    const backwards = [...s.word.word].reverse().join("");
    if (backwards === s.word.word) return;
    let last: ReturnType<typeof typeTile> = null;
    for (const letter of backwards) last = typeTile(s, letter);
    expect(last).toBe("wrong");
    expect(s.placed).toEqual([]);
    expect(s.solved).toBe(0);
  });
  it("sets the next letter for a hint, charges for it and drops the speed bonus", () => {
    const s = createGrab(words, rng());
    s.score = 100;
    expect(hintGrab(s)).toBe("hint");
    expect(spelled(s)).toBe(s.word.word[0]);
    expect(s.score).toBe(100 - GRAB.HINT_COST);
    expect(takeBack(s)).toBe(false);
    for (const letter of s.word.word.slice(1)) typeTile(s, letter);
    expect(s.score).toBe(100 - GRAB.HINT_COST + GRAB.POINTS);
  });
  it("ignores a tile that is already placed and moves on after a right answer", () => {
    const s = createGrab(words, rng());
    expect(placeTile(s, 0)).toBe("placed");
    expect(placeTile(s, 0)).toBeNull();
    takeBack(s);
    const before = s.word.id;
    for (const letter of s.word.word) typeTile(s, letter);
    const r = rng();
    for (let i = 0; i < 90; i++) stepGrab(s, 1 / 60, r);
    expect(s.word.id).not.toBe(before);
    expect(s.placed).toEqual([]);
  });
});

describe("Word Scale", () => {
  it("has six sets on each of five levels, each three different words with meanings", () => {
    for (let level = 1; level <= 5; level++)
      expect(SCALE_SETS.filter((x) => x.level === level)).toHaveLength(6);
    for (const set of SCALE_SETS) {
      expect(set.by.startsWith("how ")).toBe(true);
      expect(new Set(set.words.map((w) => w.word)).size).toBe(3);
      for (const w of set.words) {
        expect(w.word).toMatch(/^[a-z]+$/);
        expect(w.meaning.length).toBeGreaterThan(5);
      }
    }
  });
  it("never shows a staircase word, so none is given away", () => {
    for (const set of SCALE_SETS) for (const w of set.words) expect(staircase.has(w.word)).toBe(false);
  });
  it("deals the words out of order", () => {
    const s = createScale(rng());
    expect(s.order.every((v, i) => v === i)).toBe(false);
    expect([...s.order].sort()).toEqual([0, 1, 2]);
  });
  it("scores only when the weakest is on top and the strongest at the bottom", () => {
    const s = createScale(rng());
    expect(submitScale(s)).toBe(false);
    expect(s.score).toBe(0);
    expect(s.solved).toBe(0);
    const r = rng();
    for (let i = 0; i < (SCALE.REVIEW + 0.2) * 60; i++) stepScale(s, 1 / 60, r);
    expect(s.checked).toBeNull();
    expect(s.trial).toBe(2);
    s.order.sort((a, b) => a - b);
    expect(submitScale(s)).toBe(true);
    expect(s.solved).toBe(1);
    expect(s.score).toBeGreaterThanOrEqual(SCALE.POINTS);
  });
  it("moves a card to another row and locks the cards once submitted", () => {
    const s = createScale(rng());
    const top = s.order[0];
    expect(moveCard(s, 0, 2)).toBe(true);
    expect(s.order[2]).toBe(top);
    submitScale(s);
    expect(moveCard(s, 0, 1)).toBe(false);
    expect(submitScale(s)).toBeNull();
  });
});

describe("Root Finder", () => {
  it("gives every root a unique one-word meaning, three examples and a word to build", () => {
    expect(new Set(ROOT_BANK.map((r) => r.root)).size).toBe(ROOT_BANK.length);
    expect(new Set(ROOT_BANK.map((r) => r.meaning)).size).toBe(ROOT_BANK.length);
    for (let level = 1; level <= 5; level++)
      expect(ROOT_BANK.filter((r) => r.level === level).length).toBeGreaterThanOrEqual(ROOTS.BATCH);
    for (const r of ROOT_BANK) {
      expect(r.meaning).toMatch(/^[a-z]+$/);
      expect(r.examples).toHaveLength(3);
      for (const e of r.examples) {
        expect(e.word).toContain(r.root.slice(0, 3));
        expect(e.clue.length).toBeGreaterThan(8);
      }
      expect(r.parts[r.gap]).toBe(r.root);
      expect(r.built).toBe(r.parts.join(""));
      expect(r.builtMeaning.length).toBeGreaterThan(8);
    }
  });
  it("never shows a staircase word, so none is given away", () => {
    for (const r of ROOT_BANK) {
      expect(staircase.has(r.built)).toBe(false);
      for (const e of r.examples) expect(staircase.has(e.word)).toBe(false);
    }
  });
  it("offers more choices on harder levels, with exactly one right", () => {
    const root = ROOT_BANK[0]!;
    for (const kind of ["meaning", "build"] as const)
      for (let level = 1; level <= 5; level++) {
        const q = makeRootQuestion(kind, root, level, rng());
        expect(q.options).toHaveLength(rootChoices(level, kind));
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options[q.answer]).toBe(kind === "meaning" ? root.meaning : root.root);
      }
    expect(rootChoices(1, "meaning")).toBeLessThan(rootChoices(5, "meaning"));
  });
  it("asks what three roots mean, then builds words with the same three", () => {
    const s = createRoots(rng());
    const r = rng();
    const asked: string[] = [];
    for (let n = 0; n < 6; n++) {
      asked.push(`${s.q.kind}:${s.q.root.root}`);
      chooseRoot(s, s.q.answer);
      for (let i = 0; i < 70; i++) stepRoots(s, 1 / 60, r);
    }
    expect(asked.slice(0, 3).every((a) => a.startsWith("meaning:"))).toBe(true);
    expect(asked.slice(3).every((a) => a.startsWith("build:"))).toBe(true);
    expect(asked.slice(3).map((a) => a.slice(6)).sort()).toEqual(
      asked.slice(0, 3).map((a) => a.slice(8)).sort(),
    );
    expect(s.solved).toBe(6);
  });
  it("rules out a wrong choice, lets the learner try again and pays less for it", () => {
    const s = createRoots(rng());
    const wrong = s.q.answer === 0 ? 1 : 0;
    expect(chooseRoot(s, wrong)).toBe(false);
    expect(chooseRoot(s, wrong)).toBeNull();
    expect(s.solved).toBe(0);
    expect(chooseRoot(s, s.q.answer)).toBe(true);
    expect(s.score).toBe(ROOTS.RETRY_POINTS);
  });
  it("pays the full points and a speed bonus for a quick first answer", () => {
    const s = createRoots(rng());
    chooseRoot(s, s.q.answer);
    expect(s.score).toBe(ROOTS.POINTS + ROOTS.SPEED);
  });
});

describe("Twin Words", () => {
  const w = (id: string, word: string, synonyms: string[], antonyms: string[] = []) => ({
    id,
    word,
    synonyms,
    antonyms,
  });
  const words = [
    w("1", "joyful", ["glad", "delighted"], ["unhappy"]),
    w("2", "terrified", ["afraid", "scared"], ["calm"]),
    w("3", "elegant", ["graceful", "stylish"], ["clumsy"]),
    w("4", "curious", ["nosy", "inquiring"]),
    w("5", "huge", ["enormous", "vast"], ["tiny"]),
    w("6", "table", []),
  ];
  it("uses only words that have a word of the same meaning", () => {
    expect(twinWords(words).map((x) => x.id)).toEqual(["1", "2", "3", "4", "5"]);
  });
  it("starts with one twin among two words and builds to two twins among five", () => {
    expect(twinShape(1)).toEqual({ options: 2, twins: 1 });
    expect(twinShape(5)).toEqual({ options: 5, twins: 2 });
    const easy = makeTwins(words[0]!, words, 1, rng());
    expect(easy.options).toHaveLength(2);
    expect(easy.twins).toHaveLength(1);
    const hard = makeTwins(words[0]!, words, 5, rng());
    expect(hard.options).toHaveLength(5);
    expect(hard.twins.map((i) => hard.options[i]).sort()).toEqual(["delighted", "glad"]);
    expect(hard.options).toContain("unhappy");
  });
  it("never lists the word itself or a second right answer among the wrong ones", () => {
    for (let seed = 1; seed < 40; seed++) {
      const q = makeTwins(words[4]!, words, 4, mulberry32(seed));
      expect(q.options).not.toContain("huge");
      expect(new Set(q.options).size).toBe(q.options.length);
      const wrong = q.options.filter((_, i) => !q.twins.includes(i));
      for (const o of wrong) expect(words[4]!.synonyms).not.toContain(o);
    }
  });
  it("takes no wrong choice from a word that shares a meaning with the target", () => {
    const near = [...words, w("7", "big", ["huge", "large"]), w("8", "massive", ["vast", "giant"])];
    for (let seed = 1; seed < 40; seed++) {
      const q = makeTwins(words[4]!, near, 5, mulberry32(seed));
      for (const o of ["large", "giant", "big"]) expect(q.options).not.toContain(o);
    }
  });
  it("needs every twin circled, and pays a bonus for speed", () => {
    const s = createTwins(words, rng());
    s.q = makeTwins(words[0]!, words, 3, rng());
    expect(circle(s, s.q.twins[0]!)).toBe("twin");
    expect(s.solved).toBe(0);
    expect(circle(s, s.q.twins[0]!)).toBeNull();
    expect(circle(s, s.q.twins[1]!)).toBe("done");
    expect(s.solved).toBe(1);
    expect(s.score).toBe(2 * TWINS.POINTS + TWINS.SPEED);
  });
  it("turns the page on a wrong tap and names the twins", () => {
    const s = createTwins(words, rng());
    const wrong = s.q.options.findIndex((_, i) => !s.q.twins.includes(i));
    expect(circle(s, wrong)).toBe("wrong");
    expect(s.solved).toBe(0);
    expect(s.note?.text).toContain(s.q.options[s.q.twins[0]!]);
    expect(circle(s, s.q.twins[0]!)).toBeNull();
    const r = rng();
    const before = s.q.word.id;
    for (let i = 0; i < 150; i++) stepTwins(s, 1 / 60, r);
    expect(s.q.word.id).not.toBe(before);
    expect(s.crossed).toBeNull();
  });
});
