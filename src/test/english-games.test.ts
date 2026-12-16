import { describe, expect, it } from "vitest";
import { BEACON, answerBeacon, createBeacon, stepBeacon } from "@/game/sim/beacon";
import { BRIDGE_GAME, createBridge, pickBridgeTile, stepBridge, submitBridge } from "@/game/sim/bridge";
import { CARGO, answerCargo, createCargo, stepCargo } from "@/game/sim/cargo";
import { RHYME, answerRhyme, createRhyme, soundMatches, stepRhyme } from "@/game/sim/rhyme";
import { SOUND_SETS } from "@/lib/phonics";
import type { Rng } from "@/game/sim/questions";
const rng: Rng = () => 0.42;
const words = [
  { id: "1", word: "brave", meaning: "ready to face something difficult", part: "adjective", example: "The brave child helped her friend." },
  { id: "2", word: "climb", meaning: "go upwards", part: "verb", example: "They climb the hill every Saturday." },
  { id: "3", word: "harbour", meaning: "a sheltered place for ships", part: "noun", example: "The ferry enters the harbour at dawn." },
  { id: "4", word: "gentle", meaning: "kind and calm", part: "adjective", example: "A gentle voice welcomed the visitors." },
];

describe("Beacon Keeper", () => {
  it("accepts ordinary spelling differences and brings a ship home", () => {
    const s = createBeacon(words, rng);
    expect(answerBeacon(s, `  ${s.current.word.toUpperCase()} `, rng)).toBe(true);
    expect(s.ships).toBe(1);
    stepBeacon(s, BEACON.WAIT + 0.01, rng);
    expect(s.turn).toBe(1);
  });
  it("shows the right spelling after a miss without docking a ship", () => {
    const s = createBeacon(words, rng);
    expect(answerBeacon(s, "braev", rng)).toBe(false);
    expect(s.ships).toBe(0);
    expect(s.note?.text).toContain(s.current.word);
  });
  it("completes the watch after five correctly spelled words", () => {
    const s = createBeacon(words, rng);
    for (let i = 0; i < BEACON.GOAL; i++) { answerBeacon(s, s.current.word, rng); stepBeacon(s, BEACON.WAIT + 0.01, rng); }
    expect(s.outcome).toBe("ended");
  });
});

describe("Sentence Bridge", () => {
  it("lays a span only when every tile is in sentence order", () => {
    const s = createBridge(words, rng);
    const wanted = s.current.example.split(/\s+/);
    const left = [...s.tiles.keys()];
    for (const word of wanted) {
      const at = left.findIndex((i) => s.tiles[i] === word);
      pickBridgeTile(s, left.splice(at, 1)[0]!);
    }
    expect(submitBridge(s, rng)).toBe(true);
    expect(s.bridges).toBe(1);
    stepBridge(s, BRIDGE_GAME.WAIT + 0.01, rng);
    expect(s.chosen).toEqual([]);
  });
  it("leaves the bridge short when the sentence order is wrong", () => {
    const s = createBridge(words, rng);
    s.tiles.forEach((_, i) => pickBridgeTile(s, i));
    expect(submitBridge(s, rng)).toBe(false);
    expect(s.bridges).toBe(0);
  });
});

describe("Cargo Sort", () => {
  it("loads only the ferry matching the word class", () => {
    const s = createCargo(words, rng);
    const right = s.current.part as "noun" | "verb" | "adjective";
    expect(answerCargo(s, right, rng)).toBe(true);
    expect(s.loads[right]).toBe(1);
    stepCargo(s, CARGO.WAIT + 0.01, rng);
    expect(s.turn).toBe(1);
  });
  it("returns wrong cargo with the correct class in its feedback", () => {
    const s = createCargo(words, rng);
    const wrong = s.current.part === "noun" ? "verb" : "noun";
    expect(answerCargo(s, wrong, rng)).toBe(false);
    expect(s.loaded).toBe(0);
    expect(s.note?.text).toContain(s.current.part);
  });
});

describe("Rhyme Balloons", () => {
  const bank = SOUND_SETS[0]!.words.map(([word, sounds, near]) => ({ word, sounds, near: near.map((n) => n[0]!) }));
  it("always offers one matching sound and two different sounds", () => {
    for (let i = 0; i < 30; i++) {
      const s = createRhyme(bank, rng);
      const q = s.question;
      expect(q.options).toHaveLength(3);
      expect(soundMatches(q.target, q.options[q.answer]!, q.kind)).toBe(true);
      q.options.filter((_, j) => j !== q.answer).forEach((w) => expect(soundMatches(q.target, w, q.kind)).toBe(false));
    }
  });
  it("pops a balloon for the matching sound", () => {
    const s = createRhyme(bank, rng);
    expect(answerRhyme(s, s.question.answer, rng)).toBe(true);
    expect(s.popped).toBe(1);
    stepRhyme(s, RHYME.WAIT + 0.01, rng);
    expect(s.turn).toBe(1);
  });
  it("never accepts an empty or missing balloon", () => {
    const s = createRhyme(bank, rng);
    expect(answerRhyme(s, 99, rng)).toBeNull();
    expect(s.popped).toBe(0);
  });
});
