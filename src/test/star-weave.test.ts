import { describe, it, expect } from "vitest";
import { mulberry32 } from "@/game/sim/questions";
import { WHEELS } from "@/game/sim/weave-bank";
import {
  canHint,
  createWeave,
  hint,
  letterAt,
  mix,
  release,
  slots,
  spot,
  stepWeave,
  touch,
  traced,
  typeLetter,
  WEAVE,
  type WeaveState,
} from "@/game/sim/weave";
import { SEED_DECKS } from "@/data/vocabSeed";
import { UNIT_DECKS } from "@/data/unitSeed";
const DT = 1 / 60;
const spells = (word: string, letters: string) => {
  const left = letters.split("");
  return word.split("").every((ch) => {
    const at = left.indexOf(ch);
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
};
/** Trace a word on the wheel and let go. */
function weave(s: WeaveState, word: string) {
  s.trace = [];
  for (const letter of word) typeLetter(s, letter);
  return release(s);
}
function clearWheel(s: WeaveState, rng = mulberry32(3)) {
  for (const word of s.wheel.targets) weave(s, word);
  for (let i = 0; i < Math.ceil(WEAVE.SWAP_TIME / DT) + 2; i++) stepWeave(s, DT, rng);
}
describe("star weave wheels", () => {
  it("has five levels growing from four letters to seven", () => {
    expect(WHEELS.map((level) => level[0]?.letters.length)).toEqual([4, 5, 5, 6, 7]);
    for (const level of WHEELS) {
      expect(level.length).toBeGreaterThanOrEqual(6);
      expect(new Set(level.map((w) => w.letters.length)).size).toBe(1);
    }
    const slotCounts = WHEELS.map((level) => level[0]?.targets.length ?? 0);
    expect(slotCounts).toEqual([...slotCounts].sort((a, b) => a - b));
  });
  it("only asks for words its letters can spell, three letters or longer, each listed once", () => {
    for (const wheel of WHEELS.flat()) {
      const all = [...wheel.targets, ...wheel.extras];
      expect(new Set(all).size).toBe(all.length);
      for (const word of all) {
        expect(word.length).toBeGreaterThanOrEqual(WEAVE.MIN_LETTERS);
        expect(spells(word, wheel.letters), `${word} from ${wheel.letters}`).toBe(true);
      }
    }
  });
  it("never asks for a staircase word, so none is revealed early", () => {
    const themed = SEED_DECKS.flatMap((d) => d.words.map((w) => w.word.toLowerCase()));
    const units = UNIT_DECKS.flatMap((d) => d.words.map((w) => w.word.toLowerCase()));
    for (const wheel of WHEELS.flat()) {
      // The themed chapters' words cannot be made on any wheel at all.
      for (const word of themed) expect(spells(word, wheel.letters)).toBe(false);
      // The Level A units include short everyday words (lag, sage), so a wheel may happen to
      // hold their letters; it only ever counts them as a bonus the learner found unaided.
      for (const word of units) expect(wheel.targets, wheel.letters).not.toContain(word);
    }
  });
});
describe("star weave line", () => {
  it("finds the letter under the pointer and nothing between letters", () => {
    const p = spot(2, 5);
    expect(letterAt(p.x, p.y, 5)).toBe(2);
    expect(letterAt(p.x + 0.3, p.y - 0.3, 5)).toBe(2);
    expect(letterAt(0, 0, 5)).toBe(-1);
  });
  it("joins each letter once and steps back over the letter before the last", () => {
    const s = createWeave(mulberry32(1));
    expect(touch(s, 0)).toBe("add");
    expect(touch(s, 1)).toBe("add");
    expect(touch(s, 1)).toBeNull();
    expect(touch(s, 2)).toBe("add");
    expect(touch(s, 0)).toBeNull();
    expect(touch(s, 1)).toBe("back");
    expect(s.trace).toEqual([0, 1]);
    expect(traced(s)).toBe(`${s.letters[0]}${s.letters[1]}`);
  });
  it("ignores a line of fewer than three letters", () => {
    const s = createWeave(mulberry32(1));
    touch(s, 0);
    touch(s, 1);
    expect(release(s)).toBeNull();
    expect(s.trace).toEqual([]);
    expect(s.difficulty.run).toBe(0);
    expect(s.score).toBe(0);
  });
});
describe("star weave scoring", () => {
  it("scores a slot word by its length and fills its slot", () => {
    const s = createWeave(mulberry32(2));
    const word = s.wheel.targets[0] ?? "";
    expect(weave(s, word)).toBe("word");
    expect(s.score).toBe((word.length - 2) * WEAVE.LETTER_POINTS);
    expect(slots(s)[0]).toEqual({ found: true, letters: word.split("") });
  });
  it("counts another real word as a bonus and never twice", () => {
    const s = createWeave(mulberry32(2));
    const word = s.wheel.extras[0] ?? "";
    expect(weave(s, word)).toBe("bonus");
    expect(s.score).toBe(WEAVE.BONUS_POINTS);
    expect(weave(s, word)).toBe("again");
    expect(s.score).toBe(WEAVE.BONUS_POINTS);
    expect(s.difficulty.run).toBe(1);
  });
  it("a line that is not a word breaks the run but takes no points", () => {
    const s = createWeave(mulberry32(2));
    weave(s, s.wheel.targets[0] ?? "");
    const before = s.score;
    s.trace = [0, 1, 2, 3];
    const junk = traced(s);
    if (![...s.wheel.targets, ...s.wheel.extras].includes(junk)) {
      expect(release(s)).toBe("miss");
      expect(s.score).toBe(before);
      expect(s.difficulty.run).toBe(0);
      expect(s.difficulty.bestRun).toBe(1);
    }
  });
});
describe("star weave hint", () => {
  it("needs enough points, costs them, and shows one more letter each time", () => {
    const s = createWeave(mulberry32(4));
    expect(canHint(s)).toBe(false);
    expect(hint(s)).toBeNull();
    s.score = WEAVE.HINT_COST * 2 + 5;
    const first = s.wheel.targets[0] ?? "";
    expect(hint(s)).toBe(first.slice(0, 1));
    expect(s.score).toBe(WEAVE.HINT_COST + 5);
    expect(hint(s)).toBe(first.slice(0, 2));
    expect(s.score).toBe(5);
    expect(hint(s)).toBeNull();
    expect(slots(s)[0]?.letters.slice(0, 3)).toEqual([first[0], first[1], ""]);
    expect(s.hintsUsed).toBe(2);
  });
  it("never gives away a whole word", () => {
    const s = createWeave(mulberry32(4));
    s.score = 1000;
    for (let i = 0; i < 40; i++) hint(s);
    for (const slot of slots(s)) expect(slot.letters[slot.letters.length - 1]).toBe("");
    expect(canHint(s)).toBe(false);
  });
});
describe("star weave levels", () => {
  it("lights a constellation when every slot is filled, then deals a harder wheel", () => {
    const rng = mulberry32(5);
    const s = createWeave(rng);
    const firstWheel = s.wheel.letters;
    s.left = 40;
    const events: string[] = [];
    for (const word of s.wheel.targets) weave(s, word);
    expect(s.lit).toBe(1);
    expect(touch(s, 0)).toBeNull();
    for (let i = 0; i < Math.ceil(WEAVE.SWAP_TIME / DT) + 2; i++)
      events.push(...stepWeave(s, DT, rng));
    expect(events).toEqual(["lit"]);
    expect(s.level).toBe(2);
    expect(s.wheel.letters).not.toBe(firstWheel);
    expect(s.letters).toHaveLength(5);
    expect(s.found).toEqual([]);
    // The clock waited during the change and gave seconds back.
    expect(s.left).toBeGreaterThan(40 + WEAVE.CLEAR_SECONDS - 0.1);
  });
  it("never lifts the clock above its start, and stops growing at level five", () => {
    const s = createWeave(mulberry32(6));
    const dealt = new Set<string>();
    for (let i = 0; i < 7; i++) {
      dealt.add(s.wheel.letters);
      clearWheel(s);
      expect(s.left).toBeLessThanOrEqual(WEAVE.DURATION);
    }
    expect(dealt.size).toBe(7);
    expect(s.level).toBe(WEAVE.LEVELS);
    expect(s.top).toBe(WEAVE.LEVELS);
    expect(s.letters).toHaveLength(7);
    expect(s.score).toBeLessThanOrEqual(WEAVE.MAX_SCORE);
  });
  it("shuffling keeps the same letters and is free", () => {
    const s = createWeave(mulberry32(7));
    const before = [...s.letters].sort().join("");
    expect(mix(s, mulberry32(8))).toBe(true);
    expect([...s.letters].sort().join("")).toBe(before);
    expect(s.score).toBe(0);
  });
  it("ends at dawn when the clock runs out", () => {
    const rng = mulberry32(9);
    const s = createWeave(rng);
    const events: string[] = [];
    for (let i = 0; i < 60 * (WEAVE.DURATION + 1); i++) events.push(...stepWeave(s, DT, rng));
    expect(s.outcome).toBe("dawn");
    expect(events).toEqual(["dawn"]);
    expect(weave(s, s.wheel.targets[0] ?? "")).toBeNull();
  });
});
