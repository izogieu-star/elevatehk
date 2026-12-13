import { describe, it, expect } from "vitest";
import { mulberry32 } from "@/game/sim/questions";
import { createDifficulty, record, LEVEL } from "@/game/sim/difficulty";
import { answerCrane, createCrane, makeProblem, stepCrane, CRANE } from "@/game/sim/crane";
import {
  answerChameleon,
  createChameleon,
  flipEvery,
  makeRow,
  stepChameleon,
  CHAMELEON,
} from "@/game/sim/chameleon";
import {
  createPacking,
  fits,
  fitsSomehow,
  gapOrientations,
  makePuzzle,
  orientations,
  placeBlock,
  selectBlock,
  stepPacking,
  turnX,
  turnY,
  PACKING,
  PIECES,
  type PackingState,
} from "@/game/sim/packing";
import { GAMES, MISSION_GAMES } from "@/game/registry";
const DT = 1 / 60;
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
describe("Cargo Crane", () => {
  it("offers four different crates with exactly one right answer at every level", () => {
    const rng = mulberry32(11);
    for (let level = 1; level <= 5; level++)
      for (let i = 0; i < 200; i++) {
        const p = makeProblem(level, rng);
        expect(new Set(p.options).size).toBe(4);
        expect(p.options.filter((o) => o === p.answer)).toHaveLength(1);
        expect(p.options.every((o) => Number.isInteger(o) && o >= 0)).toBe(true);
      }
  });
  it("takes time off the tide for a wrong crate and sinks that crate", () => {
    const rng = mulberry32(2);
    const s = createCrane(rng);
    const wrong = s.problem.options.findIndex((o) => o !== s.problem.answer);
    expect(answerCrane(s, wrong)).toBe("drop");
    expect(s.left).toBe(CRANE.DURATION - CRANE.PENALTY);
    for (let i = 0; i < 120; i++) stepCrane(s, DT, rng);
    expect(s.problem.sunk[wrong]).toBe(true);
    expect(answerCrane(s, wrong)).toBeNull();
    expect(s.loaded).toBe(0);
  });
  it("fills the ship when every container is solved", () => {
    const rng = mulberry32(4);
    const s = createCrane(rng);
    const seen: string[] = [];
    for (let i = 0; i < 60 * 60 && s.outcome === "loading"; i++) {
      answerCrane(s, s.problem.options.indexOf(s.problem.answer));
      seen.push(...stepCrane(s, DT, rng));
    }
    expect(s.outcome).toBe("full");
    expect(s.loaded).toBe(CRANE.SLOTS);
    expect(seen.filter((e) => e === "loaded")).toHaveLength(CRANE.SLOTS);
    expect(s.score).toBeGreaterThan(CRANE.SLOTS * CRANE.POINTS + CRANE.FULL_BONUS);
  });
  it("lets the ship sail part-loaded when the tide runs out", () => {
    const rng = mulberry32(4);
    const s = createCrane(rng);
    while (s.outcome === "loading") stepCrane(s, DT, rng);
    expect(s.outcome).toBe("part");
    expect(s.loaded).toBe(0);
  });
});
describe("Chameleon Crossing", () => {
  it("always has exactly one pad matching the target under the rule shown", () => {
    const rng = mulberry32(21);
    for (const rule of ["ink", "word"] as const)
      for (let level = 1; level <= 5; level++)
        for (let i = 0; i < 200; i++) {
          const row = makeRow(rule, level, rng);
          const matching = row.pads.filter((p) => p[rule] === row.target);
          expect(matching).toHaveLength(1);
          expect(row.pads[row.answer]?.[rule]).toBe(row.target);
        }
  });
  it("changes which pad is right when the rule flips", () => {
    const rng = mulberry32(8);
    const s = createChameleon(rng);
    expect(s.row.rule).toBe("ink");
    let flipped = false;
    for (let i = 0; i < 30 * 60 && !flipped; i++) {
      flipped = answerChameleon(s, s.row.answer, rng) === "flip";
      stepChameleon(s, DT);
    }
    expect(flipped).toBe(true);
    expect(s.row.rule).toBe("word");
    expect(s.row.pads[s.row.answer]?.word).toBe(s.row.target);
    expect(s.row.pads[s.row.answer]?.ink).not.toBe(s.row.target);
    expect(flipEvery(5)).toBeLessThan(flipEvery(2));
  });
  it("reaches the far bank after the last right hop", () => {
    const rng = mulberry32(8);
    const s = createChameleon(rng);
    while (s.outcome === "crossing") {
      answerChameleon(s, s.row.answer, rng);
      stepChameleon(s, DT);
    }
    expect(s.outcome).toBe("across");
    expect(s.hops).toBe(CHAMELEON.HOPS);
  });
  it("costs time and no progress on a wrong pad", () => {
    const rng = mulberry32(8);
    const s = createChameleon(rng);
    expect(answerChameleon(s, (s.row.answer + 1) % 4, rng)).toBe("sink");
    expect(s.hops).toBe(0);
    expect(s.left).toBe(CHAMELEON.DURATION - CHAMELEON.PENALTY);
  });
});
describe("Parcel Packing", () => {
  it("turns every block through 24 or fewer positions and back to where it started", () => {
    for (const piece of Object.values(PIECES)) {
      expect(orientations(piece).length).toBeLessThanOrEqual(24);
      expect(fits(turnY(turnY(turnY(turnY(piece)))), piece)).toBe(true);
      expect(fits(turnX(turnX(piece, 1), -1), piece)).toBe(true);
      expect(gapOrientations(piece).length).toBeGreaterThan(0);
    }
  });
  it("gives exactly one block that fits the gap; the decoys never do", () => {
    const rng = mulberry32(31);
    for (let level = 1; level <= 5; level++)
      for (let i = 0; i < 150; i++) {
        const p = makePuzzle(level, rng);
        expect(p.blocks).toHaveLength(3);
        expect(p.blocks.map((b) => fitsSomehow(b, p.gap))).toEqual(
          [0, 1, 2].map((n) => n === p.answer),
        );
        expect(p.blocks.some((b) => fits(b, p.gap))).toBe(false);
      }
  });
  /** Turn the chosen block until it matches the gap, as a player would. */
  function solve(s: PackingState) {
    selectBlock(s, s.puzzle.answer);
    const want = s.puzzle.gap;
    const queue: { shape: (typeof s.puzzle.blocks)[number]; path: ("x" | "y")[] }[] = [
      { shape: s.puzzle.blocks[s.puzzle.answer] ?? [], path: [] },
    ];
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (fits(next.shape, want)) {
        s.puzzle.blocks[s.puzzle.answer] = next.shape;
        return;
      }
      if (next.path.length > 5) continue;
      queue.push(
        { shape: turnX(next.shape), path: [...next.path, "x"] },
        { shape: turnY(next.shape), path: [...next.path, "y"] },
      );
    }
  }
  it("lifts the drone off once every layer is packed", () => {
    const rng = mulberry32(6);
    const s = createPacking(rng);
    while (s.outcome === "packing") {
      if (s.busy <= 0) {
        solve(s);
        expect(placeBlock(s)).toBe("fit");
      }
      stepPacking(s, DT, rng);
    }
    expect(s.outcome).toBe("lifted");
    expect(s.layers).toBe(PACKING.LAYERS);
  });
  it("ends the layer and costs time when the moves run out", () => {
    const rng = mulberry32(6);
    const s = createPacking(rng);
    const first = s.puzzle;
    selectBlock(s, (s.puzzle.answer + 1) % 3);
    const results: (string | null)[] = [];
    for (let i = 0; i < first.moves; i++) {
      results.push(placeBlock(s));
      for (let f = 0; f < 60; f++) stepPacking(s, DT, rng);
      if (s.puzzle === first) selectBlock(s, (s.puzzle.answer + 1) % 3);
    }
    expect(results.at(-1)).toBe("spill");
    expect(results.slice(0, -1).every((r) => r === "bounce")).toBe(true);
    expect(s.puzzle).not.toBe(first);
    expect(s.layers).toBe(0);
    expect(s.left).toBeLessThan(PACKING.DURATION - PACKING.PENALTY);
  });
});
describe("games hall", () => {
  it("lists the two word games and the three Phase 1 missions, and nothing else", () => {
    expect(GAMES.map((g) => g.id)).toEqual(["runner", "glide", "crane", "packing", "chameleon"]);
    expect(MISSION_GAMES).toEqual(["crane", "packing", "chameleon"]);
  });
});
describe("mission rewards", () => {
  it("counts the three mission games toward the goal and streak, but not the two word games", async () => {
    const { isMission, MISSION_MINUTES } = await import("@/lib/quest-rules");
    expect(["crane", "packing", "chameleon"].every(isMission)).toBe(true);
    expect(["runner", "glide"].some(isMission)).toBe(false);
    expect(MISSION_MINUTES).toBeGreaterThan(0);
  });
});
