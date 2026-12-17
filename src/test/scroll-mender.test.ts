import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/game/sim/questions";
import { GLOSS, PASSAGES } from "@/game/sim/mend-bank";
import {
  choose,
  createMend,
  MEND,
  page,
  parseLine,
  stepMend,
  tapWord,
  toFix,
  type MendState,
} from "@/game/sim/mend";
import { SEED_DECKS } from "@/data/vocabSeed";
import { UNIT_DECKS } from "@/data/unitSeed";
const DT = 1 / 60;
const rng = () => mulberry32(7);
const wrongAt = (s: MendState) =>
  (s.lines[s.line] ?? []).findIndex((t, i) => t.fix && !s.fixed.includes(`${s.line}-${i}`));
const soundAt = (s: MendState) => (s.lines[s.line] ?? []).findIndex((t) => !t.fix);
/** Mend the next wrong word correctly. */
function mendOne(s: MendState, r = rng()) {
  const i = wrongAt(s);
  const fix = s.lines[s.line]?.[i]?.fix;
  if (!fix) throw new Error("Nothing to mend.");
  expect(tapWord(s, i, r)).toBe("spot");
  expect(choose(s, fix.right)).toBe("fix");
}
function mendScroll(s: MendState) {
  const title = s.passage.id;
  while (s.passage.id === title && s.swap <= 0) mendOne(s);
}
describe("scroll mender passages", () => {
  const fixes = PASSAGES.flatMap((p) =>
    p.lines.flatMap((line) => parseLine(line).flatMap((t) => (t.fix ? [t.fix] : []))),
  );
  it("has at least two scrolls on each of the five levels", () => {
    for (let level = 1; level <= MEND.LEVELS; level++)
      expect(PASSAGES.filter((p) => p.level === level).length).toBeGreaterThanOrEqual(2);
    expect(PASSAGES.every((p) => p.level >= 1 && p.level <= MEND.LEVELS)).toBe(true);
  });
  it("hides at least one wrong word in every sentence and leaves no marks in the text", () => {
    for (const p of PASSAGES)
      for (const line of p.lines) {
        const tokens = parseLine(line);
        expect(tokens.some((t) => t.fix)).toBe(true);
        for (const t of tokens) expect(t.pre + t.word + t.post).not.toMatch(/[[\]|~]/);
      }
  });
  it("offers three different single words for every fix, each replacement with a note", () => {
    for (const f of fixes) {
      expect(new Set([f.right, f.wrong, f.decoy]).size).toBe(3);
      for (const word of [f.right, f.wrong, f.decoy]) expect(word).toMatch(/^[a-z]+$/);
      expect(GLOSS[f.right]).toBeTruthy();
      expect(GLOSS[f.decoy]).toBeTruthy();
    }
  });
  it("gives harder levels more words to mend", () => {
    const perLevel = (level: number) =>
      Math.min(
        ...PASSAGES.filter((p) => p.level === level).map(
          (p) => p.lines.flatMap(parseLine).filter((t) => t.fix).length,
        ),
      );
    expect(perLevel(1)).toBeLessThan(perLevel(2));
    expect(perLevel(2)).toBeLessThan(perLevel(3));
    expect(perLevel(5)).toBeGreaterThanOrEqual(perLevel(3));
  });
  it("never uses a staircase word as a wrong word or a replacement, so none is given away", () => {
    const vocabulary = new Set([...SEED_DECKS, ...UNIT_DECKS].flatMap((d) => d.words.map((w) => w.word.toLowerCase())));
    for (const f of fixes)
      for (const word of [f.right, f.wrong, f.decoy]) expect(vocabulary.has(word)).toBe(false);
  });
});
describe("scroll mender rules", () => {
  it("shows one sentence at first, with the wrong word in place", () => {
    const s = createMend(rng());
    expect(s.level).toBe(1);
    expect(page(s)).toHaveLength(1);
    const i = wrongAt(s);
    expect(page(s)[0]?.[i]?.word).toBe(s.lines[0]?.[i]?.fix?.wrong);
    expect(toFix(s)).toBeGreaterThan(0);
  });
  it("picks up a wrong word for 10 points and offers the right word and one decoy", () => {
    const s = createMend(rng());
    const i = wrongAt(s);
    const fix = s.lines[0]?.[i]?.fix;
    expect(tapWord(s, i, rng())).toBe("spot");
    expect(s.score).toBe(MEND.SPOT_POINTS);
    expect([...s.cards].sort()).toEqual([fix?.right, fix?.decoy].sort());
    // Tapping it again, or a sound word while choosing, changes nothing.
    expect(tapWord(s, i, rng())).toBeNull();
    expect(tapWord(s, soundAt(s), rng())).toBeNull();
    expect(s.score).toBe(MEND.SPOT_POINTS);
  });
  it("takes 3 seconds and no points for tapping a word that was fine", () => {
    const s = createMend(rng());
    expect(tapWord(s, soundAt(s), rng())).toBe("slip");
    expect(s.left).toBe(MEND.DURATION - MEND.WORD_SLIP);
    expect(s.score).toBe(0);
    expect(s.slips).toBe(1);
  });
  it("writes in the right word, adds 20 points and reveals the next sentence", () => {
    const s = createMend(rng());
    s.left = 50;
    const i = wrongAt(s);
    const right = s.lines[0]?.[i]?.fix?.right;
    mendOne(s);
    expect(s.score).toBe(MEND.SPOT_POINTS + MEND.FIX_POINTS);
    expect(s.left).toBe(50 + MEND.FIX_SECONDS);
    expect(page(s)[0]?.[i]).toMatchObject({ word: right, state: "mended" });
    expect(page(s)).toHaveLength(2);
  });
  it("takes 5 seconds for a wrong replacement and still shows the right word", () => {
    const s = createMend(rng());
    const i = wrongAt(s);
    const fix = s.lines[0]?.[i]?.fix;
    tapWord(s, i, rng());
    expect(choose(s, fix?.decoy ?? "")).toBe("slip");
    expect(s.left).toBe(MEND.DURATION - MEND.CARD_SLIP);
    expect(s.score).toBe(MEND.SPOT_POINTS);
    expect(page(s)[0]?.[i]?.word).toBe(fix?.right);
    expect(s.fixes).toBe(0);
  });
  it("keeps a sentence open until every wrong word in it is mended", () => {
    const s = createMend(rng(), 3);
    while (toFix(s) < 2) mendOne(s);
    const line = s.line;
    mendOne(s);
    expect(s.line).toBe(line);
    expect(toFix(s)).toBe(1);
  });
  it("brings a harder scroll after a clean one, pausing the clock while it is reviewed", () => {
    const s = createMend(rng());
    const first = s.passage.id;
    mendScroll(s);
    expect(s.mended).toBe(1);
    expect(s.swap).toBeGreaterThan(0);
    const left = s.left;
    const events = stepMend(s, DT, rng());
    expect(events).toContain("mended");
    expect(s.left).toBe(left);
    for (let i = 0; i < 60 * 3; i++) stepMend(s, DT, rng());
    expect(s.level).toBe(2);
    expect(s.top).toBe(2);
    expect(s.passage.id).not.toBe(first);
    expect(s.passage.level).toBe(2);
    expect(page(s)).toHaveLength(1);
  });
  it("eases off after a scroll with three slips", () => {
    const s = createMend(rng(), 3);
    for (let i = 0; i < MEND.DOWN_SLIPS; i++) tapWord(s, soundAt(s), rng());
    mendScroll(s);
    for (let i = 0; i < 60 * 3; i++) stepMend(s, DT, rng());
    expect(s.level).toBe(2);
    expect(s.top).toBe(3);
  });
  it("starts from the level the learner last reached, within one to five", () => {
    expect(createMend(rng(), 4).passage.level).toBe(4);
    expect(createMend(rng(), 9).level).toBe(5);
    expect(createMend(rng(), 0).level).toBe(1);
  });
  it("never repeats a scroll while unread ones remain", () => {
    const s = createMend(rng(), 5);
    for (let n = 0; n < PASSAGES.length - 1; n++) {
      s.left = MEND.DURATION;
      mendScroll(s);
      for (let i = 0; i < 60 * 3; i++) stepMend(s, DT, rng());
    }
    expect(new Set(s.seen).size).toBe(PASSAGES.length);
  });
  it("ends when the clock runs out, and counts as complete after two scrolls", () => {
    const s = createMend(rng());
    for (let n = 0; n < MEND.GOAL; n++) {
      mendScroll(s);
      for (let i = 0; i < 60 * 3; i++) stepMend(s, DT, rng());
    }
    expect(s.mended).toBe(MEND.GOAL);
    for (let i = 0; i < 60 * (MEND.DURATION + 1); i++) stepMend(s, DT, rng());
    expect(s.outcome).toBe("dusk");
    expect(tapWord(s, wrongAt(s), rng())).toBeNull();
    expect(s.score).toBeLessThanOrEqual(MEND.MAX_SCORE);
  });
});
