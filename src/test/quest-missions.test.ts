import { describe, it, expect } from "vitest";
import { mulberry32 } from "@/game/sim/questions";
import { createDifficulty, record, LEVEL } from "@/game/sim/difficulty";
import { createRain, makeSum, stepRain, typeRain, RAIN } from "@/game/sim/rain";
import { createTram, stepTram, toggleGate, TRAM } from "@/game/sim/tram";
import {
  answerLantern,
  createLantern,
  flipEvery,
  makeRow,
  stepLantern,
  LANTERN,
} from "@/game/sim/lantern";
import {
  createMatch,
  multiplier,
  recap,
  stepMatch,
  tapMatch,
  MATCH,
  MATCH_GENTLE,
  type MatchState,
} from "@/game/sim/match";
import { GAMES, MISSION_GAMES, OPEN_GAMES } from "@/game/registry";
const DT = 1 / 60;
const words = ["privacy", "device", "online", "digital", "network", "impact"].map((word) => ({
  id: word,
  word,
  meaning: `meaning of ${word}`,
}));
describe("mission difficulty", () => {
  it("steps up after three right in a row and eases off after two wrong in a row", () => {
    const d = createDifficulty();
    expect(record(d, true)).toBeNull();
    expect(record(d, true)).toBeNull();
    expect(record(d, true)).toBe("up");
    expect(d.level).toBe(LEVEL.START + 1);
    expect(record(d, false)).toBeNull();
    expect(record(d, false)).toBe("down");
    expect(d.level).toBe(LEVEL.START);
    expect(d.top).toBe(LEVEL.START + 1);
    expect(d.bestRun).toBe(3);
  });
  it("needs the wrong answers to be in a row before easing off", () => {
    const d = createDifficulty();
    record(d, false);
    record(d, true);
    expect(record(d, false)).toBeNull();
    expect(d.level).toBe(LEVEL.START);
  });
});
/** Evaluate a sum as written, to check the stated answer independently. */
function evaluate(text: string) {
  const pct = /^(\d+)% of (\d+)$/.exec(text);
  if (pct) return (Number(pct[1]) * Number(pct[2])) / 100;
  return Function(
    `"use strict";return (${text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")})`,
  )() as number;
}
describe("Rain Garden", () => {
  it("writes sums whose stated answer is right, whole and not negative at every level", () => {
    const rng = mulberry32(3);
    for (let level = 1; level <= 5; level++)
      for (let i = 0; i < 300; i++) {
        const sum = makeSum(level, rng);
        expect(evaluate(sum.text), sum.text).toBe(sum.answer);
        expect(Number.isInteger(sum.answer) && sum.answer >= 0, sum.text).toBe(true);
      }
  });
  it("pops a drop and grows a flower the moment its answer is typed", () => {
    const rng = mulberry32(5);
    const s = createRain(rng);
    const drop = s.drops[0]!;
    const digits = String(drop.answer).split("");
    const results = digits.map((d) => typeRain(s, d));
    expect(results.at(-1)).toBe("pop");
    expect(s.flowers).toBe(1);
    expect(s.drops.some((d) => d.id === drop.id)).toBe(false);
    expect(s.score).toBeGreaterThan(0);
  });
  it("makes the drops lurch down when a wrong number is typed", () => {
    const rng = mulberry32(5);
    const s = createRain(rng);
    const drop = s.drops[0]!;
    const wrong = String(drop.answer).startsWith("9") ? "8" : "9";
    expect(typeRain(s, wrong)).toBe("wrong");
    expect(drop.fall).toBeCloseTo(RAIN.LURCH);
    expect(s.typed).toBe("");
    expect(s.flowers).toBe(0);
  });
  it("cracks a pot for each unsolved drop and ends on the third", () => {
    const rng = mulberry32(8);
    const s = createRain(rng);
    let cracks = 0;
    for (let i = 0; i < 60 * 80 && s.outcome === "raining"; i++)
      cracks += stepRain(s, DT, rng).filter((e) => e === "crack").length;
    expect(cracks).toBe(RAIN.POTS);
    expect(s.outcome).toBe("cracked");
    expect(s.pots).toBe(0);
  });
  it("brings the garden into bloom when every flower has grown", () => {
    const rng = mulberry32(9);
    const s = createRain(rng);
    for (let i = 0; i < 60 * 75 && s.outcome === "raining"; i++) {
      const drop = s.drops[0];
      if (drop) for (const d of String(drop.answer)) typeRain(s, d);
      stepRain(s, DT, rng);
    }
    expect(s.outcome).toBe("bloom");
    expect(s.flowers).toBe(RAIN.FLOWERS);
    expect(s.pots).toBe(RAIN.POTS);
  });
  it("never has two drops with the same answer in the sky", () => {
    const rng = mulberry32(21);
    const s = createRain(rng);
    for (let i = 0; i < 60 * 20 && s.outcome === "raining"; i++) {
      stepRain(s, DT, rng);
      expect(new Set(s.drops.map((d) => d.answer)).size).toBe(s.drops.length);
      if (s.drops.length > 3) for (const d of String(s.drops[0]!.answer)) typeRain(s, d);
    }
  });
});
describe("Tram Junction", () => {
  it("bumps trams from crossing lines and takes one of three chances", () => {
    const s = createTram();
    s.trams.push(
      { id: 1, from: 0, d: 3, route: 1, through: false },
      { id: 2, from: 1, d: 3, route: 2, through: false },
    );
    s.spawnIn = 99;
    const events: string[] = [];
    for (let i = 0; i < 120; i++) events.push(...stepTram(s, DT, () => 0.5));
    expect(events).toContain("bump");
    expect(s.chances).toBe(TRAM.CHANCES - 1);
    expect(s.trams).toHaveLength(0);
    expect(s.through).toBe(0);
  });
  it("holds a tram at a shut gate and lets the other line through safely", () => {
    const s = createTram();
    s.trams.push(
      { id: 1, from: 0, d: 4, route: 1, through: false },
      { id: 2, from: 1, d: 4, route: 2, through: false },
    );
    s.spawnIn = 99;
    expect(toggleGate(s, 1)).toBe("shut");
    for (let i = 0; i < 180; i++) stepTram(s, DT, () => 0.5);
    expect(s.through).toBe(1);
    expect(s.chances).toBe(TRAM.CHANCES);
    expect(s.trams.find((t) => t.id === 2)?.d).toBe(TRAM.STOP);
    expect(toggleGate(s, 1)).toBe("open");
    for (let i = 0; i < 180; i++) stepTram(s, DT, () => 0.5);
    expect(s.through).toBe(2);
  });
  it("lets trams facing each other on one line pass without a bump", () => {
    const s = createTram();
    s.trams.push(
      { id: 1, from: 0, d: 3, route: 1, through: false },
      { id: 2, from: 2, d: 3, route: 2, through: false },
    );
    s.spawnIn = 99;
    for (let i = 0; i < 240; i++) stepTram(s, DT, () => 0.5);
    expect(s.through).toBe(2);
    expect(s.chances).toBe(TRAM.CHANCES);
  });
  it("queues trams behind one waiting at a gate", () => {
    const s = createTram();
    toggleGate(s, 0);
    s.trams.push(
      { id: 1, from: 0, d: 5, route: 1, through: false },
      { id: 2, from: 0, d: 8, route: 2, through: false },
    );
    s.spawnIn = 99;
    for (let i = 0; i < 300; i++) stepTram(s, DT, () => 0.5);
    expect(s.trams.map((t) => t.d)).toEqual([TRAM.STOP, TRAM.STOP + TRAM.GAP]);
  });
  it("clears the junction when a careful controller alternates the two lines", () => {
    const rng = mulberry32(4);
    const s = createTram();
    for (let i = 0; i < 60 * TRAM.DURATION && s.outcome === "running"; i++) {
      // Open one line at a time, and only switch once the crossing is empty.
      const busy = s.trams.filter((t) => t.d < TRAM.STOP && t.d > -TRAM.BOX - 0.2);
      const want = busy[0] ? busy[0].from % 2 : Math.floor(i / 150) % 2;
      for (let a = 0; a < 4; a++) if (s.gates[a] !== (a % 2 === want)) toggleGate(s, a);
      stepTram(s, DT, rng);
    }
    expect(s.outcome).toBe("cleared");
    expect(s.chances).toBe(TRAM.CHANCES);
    expect(s.through).toBeGreaterThanOrEqual(TRAM.GOAL);
  });
  it("loses chances when the gates are left open", () => {
    const rng = mulberry32(4);
    const s = createTram();
    for (let i = 0; i < 60 * TRAM.DURATION && s.outcome === "running"; i++) stepTram(s, DT, rng);
    expect(s.chances).toBeLessThan(TRAM.CHANCES);
  });
});
describe("Lantern Bridge", () => {
  it("has exactly one lantern matching the rule in every row", () => {
    const rng = mulberry32(2);
    for (let level = 1; level <= 5; level++)
      for (const rule of ["ink", "word"] as const)
        for (let i = 0; i < 200; i++) {
          const row = makeRow(rule, level, rng);
          const matching = row.lamps.filter((l) => l[rule] === row.target);
          expect(matching).toHaveLength(1);
          expect(row.lamps[row.answer]).toBe(matching[0]);
        }
  });
  it("flips the rule after the set number of right lanterns", () => {
    const rng = mulberry32(12);
    const s = createLantern(rng);
    const most = flipEvery(s.difficulty.level);
    const results: (string | null)[] = [];
    while (!results.includes("flip") && results.length < most) {
      results.push(answerLantern(s, s.row.answer, rng));
      for (let f = 0; f < 60; f++) stepLantern(s, DT);
    }
    expect(results.at(-1)).toBe("flip");
    expect(results.slice(0, -1).every((r) => r === "hang")).toBe(true);
    expect(s.row.rule).toBe("word");
  });
  it("drops a wrong lantern and takes time off the clock", () => {
    const rng = mulberry32(12);
    const s = createLantern(rng);
    expect(answerLantern(s, (s.row.answer + 1) % 4, rng)).toBe("drop");
    expect(s.left).toBe(LANTERN.DURATION - LANTERN.PENALTY);
    expect(s.hung).toBe(0);
  });
  it("lights the bridge once every lantern is hung", () => {
    const rng = mulberry32(12);
    const s = createLantern(rng);
    while (s.outcome === "hanging") {
      if (s.busy <= 0) answerLantern(s, s.row.answer, rng);
      stepLantern(s, DT);
    }
    expect(s.outcome).toBe("lit");
    expect(s.hung).toBe(LANTERN.LANTERNS);
  });
});
/** Find the slots of a matching pair on the board. */
function pair(s: MatchState) {
  const left = s.columns[0].findIndex((t) => t?.state === "idle");
  const word = s.columns[0][left]?.word ?? -1;
  return { left, right: s.columns[1].findIndex((t) => t?.word === word), word };
}
describe("Word Match", () => {
  it("shows every word on the board with its meaning in the other column", () => {
    const s = createMatch(words, mulberry32(1));
    const left = s.columns[0].map((t) => t!.word).sort();
    const right = s.columns[1].map((t) => t!.word).sort();
    expect(left).toEqual(right);
    expect(new Set(left).size).toBe(MATCH.ROWS);
  });
  it("clears a right pair, scores it and brings in a word that was not on the board", () => {
    const rng = mulberry32(1);
    const s = createMatch(words, rng);
    const before = s.columns[0].map((t) => t!.word);
    const p = pair(s);
    expect(tapMatch(s, 0, p.left)).toBe("select");
    expect(tapMatch(s, 1, p.right)).toBe("match");
    expect(s.pairs).toBe(1);
    expect(s.score).toBe(MATCH.POINTS);
    for (let i = 0; i < 60; i++) stepMatch(s, DT, rng);
    const now = s.columns[0][p.left]!.word;
    expect(before).not.toContain(now);
    expect(s.columns[1][p.right]!.word).toBe(now);
  });
  it("breaks the combo and costs time for a wrong pair", () => {
    const rng = mulberry32(1);
    const s = createMatch(words, rng);
    const p = pair(s);
    tapMatch(s, 0, p.left);
    tapMatch(s, 1, p.right);
    for (let i = 0; i < 60; i++) stepMatch(s, DT, rng);
    const q = pair(s);
    const wrong = s.columns[1].findIndex((t) => t?.word !== q.word);
    const left = s.left;
    tapMatch(s, 0, q.left);
    expect(tapMatch(s, 1, wrong)).toBe("miss");
    expect(s.combo).toBe(0);
    expect(s.left).toBe(left - MATCH.PENALTY);
    expect(recap(s).review).toBe(words[q.word]!.word);
  });
  it("raises the multiplier every three pairs in a row, up to four times", () => {
    expect([1, 3, 4, 6, 7, 10, 40].map(multiplier)).toEqual([1, 1, 2, 2, 3, 4, 4]);
  });
  it("finishes a staircase sprint when the goal number of pairs is cleared", () => {
    const rng = mulberry32(1);
    const s = createMatch(words, rng, 10);
    while (s.outcome === "matching") {
      const p = pair(s);
      if (p.left >= 0 && p.right >= 0 && s.columns[1][p.right]?.state === "idle") {
        tapMatch(s, 0, p.left);
        tapMatch(s, 1, p.right);
      }
      stepMatch(s, DT, rng);
    }
    expect(s.outcome).toBe("cleared");
    expect(s.pairs).toBe(10);
    expect(recap(s).practised).toBe(words.length);
    expect(recap(s).accuracy).toBe(100);
  });
  it("ends when the clock runs out in the games hall", () => {
    const rng = mulberry32(1);
    const s = createMatch(words, rng);
    for (let i = 0; i < 60 * 61; i++) stepMatch(s, DT, rng);
    expect(s.outcome).toBe("time");
  });
  it("plays gentler for Primary: fewer tiles and a softer penalty", () => {
    const rng = mulberry32(1);
    const s = createMatch(words, rng, null, true);
    expect(s.gentle).toBe(true);
    expect(s.columns[0]).toHaveLength(MATCH_GENTLE.ROWS);
    expect(s.columns[0].length).toBeLessThan(MATCH.ROWS);
    const p = pair(s);
    tapMatch(s, 0, p.left);
    tapMatch(s, 1, p.right);
    for (let i = 0; i < 60; i++) stepMatch(s, DT, rng);
    const q = pair(s);
    const left = s.left;
    tapMatch(s, 0, q.left);
    tapMatch(s, 1, s.columns[1].findIndex((t) => t?.word !== q.word));
    expect(s.left).toBe(left - MATCH_GENTLE.PENALTY);
  });
  it("keeps the standard board when gentle is not set", () => {
    const s = createMatch(words, mulberry32(1));
    expect(s.gentle).toBe(false);
    expect(s.columns[0]).toHaveLength(MATCH.ROWS);
  });
});
describe("games hall", () => {
  it("lists the three word games and every mission, and nothing else", () => {
    expect(GAMES.map((g) => g.id)).toEqual([
      "runner",
      "glide",
      "match",
      "rain",
      "tram",
      "lantern",
      "weave",
      "mend",
      "beacon",
      "bridge",
      "cargo",
      "rhyme",
      "tide",
      "grab",
      "scale",
      "roots",
      "twins",
    ]);
    expect(MISSION_GAMES).toEqual(["rain", "tram", "lantern", "weave", "mend", "beacon", "bridge", "cargo", "rhyme", "tide", "grab", "scale", "roots", "twins"]);
  });
  it("offers only the English games, keeping the hidden ones valid for their saved scores", () => {
    expect(OPEN_GAMES.map((g) => g.id)).toEqual(["runner", "glide", "match", "weave", "mend", "beacon", "bridge", "cargo", "rhyme", "tide", "grab", "scale", "roots", "twins"]);
    expect(GAMES.map((g) => g.id)).toEqual(expect.arrayContaining(["rain", "tram", "lantern"]));
  });
});
describe("mission rewards", () => {
  it("counts the mission games toward the goal and streak, but not the word games", async () => {
    const { isMission, MISSION_MINUTES } = await import("@/lib/quest-rules");
    expect(["rain", "tram", "lantern"].every(isMission)).toBe(true);
    expect(["runner", "glide", "match"].some(isMission)).toBe(false);
    expect(MISSION_MINUTES).toBeGreaterThan(0);
  });
});
