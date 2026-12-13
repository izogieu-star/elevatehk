// Parcel Packing rules. Pure TypeScript: blocks are small sets of unit cubes.
import type { Rng } from "./questions";
import { createDifficulty, int, pick, record, shuffle, type Difficulty } from "./difficulty";
export type Cell = readonly [number, number, number];
export type Shape = readonly Cell[];
export const PACKING = {
  DURATION: 90,
  LAYERS: 5,
  BOX: [4, 2, 4],
  PENALTY: 6,
  PLACE_TIME: 0.8,
  BOUNCE_TIME: 0.55,
  POINTS: 20,
  LEVEL_POINTS: 4,
  FIRST_TRY: 10,
  LIFT_BONUS: 50,
  SECOND_BONUS: 2,
  MAX_SCORE: 1000,
} as const;
/** Move a shape to the corner and sort it, so equal shapes compare equal. */
export function normalize(cells: Shape): Shape {
  let mx = Infinity;
  let my = Infinity;
  let mz = Infinity;
  for (const [x, y, z] of cells) {
    mx = Math.min(mx, x);
    my = Math.min(my, y);
    mz = Math.min(mz, z);
  }
  return cells
    .map(([x, y, z]): Cell => [x - mx, y - my, z - mz])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}
export const shapeKey = (cells: Shape) =>
  normalize(cells)
    .map((c) => c.join(","))
    .join("|");
/** Quarter turn about the upright axis; +1 brings the front round to the right. */
export const turnY = (cells: Shape, dir: 1 | -1 = 1) =>
  normalize(cells.map(([x, y, z]): Cell => (dir === 1 ? [z, y, -x] : [-z, y, x])));
/** Quarter turn about the left-right axis; +1 tips the top toward you. */
export const turnX = (cells: Shape, dir: 1 | -1 = 1) =>
  normalize(cells.map(([x, y, z]): Cell => (dir === 1 ? [x, -z, y] : [x, z, -y])));
export const mirror = (cells: Shape) => normalize(cells.map(([x, y, z]): Cell => [-x, y, z]));
/** Every way a shape can be turned (up to 24). */
export function orientations(cells: Shape): Shape[] {
  const seen = new Map<string, Shape>();
  const queue: Shape[] = [normalize(cells)];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const key = shapeKey(next);
    if (seen.has(key)) continue;
    seen.set(key, next);
    queue.push(turnX(next), turnY(next));
  }
  return [...seen.values()];
}
/** A block fits a gap only when, turned as it is now, it has exactly the gap's shape. */
export const fits = (block: Shape, gap: Shape) => shapeKey(block) === shapeKey(gap);
export const fitsSomehow = (block: Shape, gap: Shape) =>
  orientations(block).some((o) => fits(o, gap));
export function extent(cells: Shape): [number, number, number] {
  const n = normalize(cells);
  return [
    Math.max(...n.map((c) => c[0])) + 1,
    Math.max(...n.map((c) => c[1])) + 1,
    Math.max(...n.map((c) => c[2])) + 1,
  ];
}
export const PIECES = {
  L4: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [0, 0, 1],
  ],
  T4: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [1, 0, 1],
  ],
  S4: [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [2, 0, 1],
  ],
  O4: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [1, 0, 1],
  ],
  tripod: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  screwR: [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [1, 1, 1],
  ],
  screwL: [
    [0, 0, 0],
    [-1, 0, 0],
    [-1, 0, 1],
    [-1, 1, 1],
  ],
  L5: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
    [0, 0, 1],
  ],
  P5: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [0, 0, 1],
    [1, 0, 1],
  ],
  T5: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [1, 0, 1],
    [1, 0, 2],
  ],
  W5: [
    [0, 0, 0],
    [1, 0, 0],
    [1, 0, 1],
    [2, 0, 1],
    [2, 0, 2],
  ],
  hookR: [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [2, 0, 1],
    [2, 1, 1],
  ],
  hookL: [
    [0, 0, 0],
    [-1, 0, 0],
    [-2, 0, 0],
    [-2, 0, 1],
    [-2, 1, 1],
  ],
} as const satisfies Record<string, Shape>;
export type PieceName = keyof typeof PIECES;
/** Which blocks appear at each level: flat shapes first, then 3D and mirror-image ones. */
export const POOLS: Record<number, readonly PieceName[]> = {
  1: ["L4", "T4", "S4", "O4"],
  2: ["L4", "T4", "S4", "tripod"],
  3: ["tripod", "screwR", "screwL", "S4", "T4"],
  4: ["L5", "P5", "T5", "W5", "hookR", "hookL"],
  5: ["hookR", "hookL", "L5", "P5", "T5", "W5"],
};
export const movesFor = (level: number) => (level <= 2 ? 3 : 2);
/** Ways a block can sit in the crate layer as a gap you can drop it into from above. */
export function gapOrientations(cells: Shape): Shape[] {
  const [W, H, D] = PACKING.BOX;
  return orientations(cells).filter((o) => {
    const [w, h, d] = extent(o);
    if (w > W || h > H || d > D) return false;
    const keys = new Set(o.map((c) => c.join(",")));
    return o.every(([x, y, z]) => y === h - 1 || keys.has(`${x},${y + 1},${z}`));
  });
}
export type Puzzle = { gap: Shape; blocks: Shape[]; answer: number; moves: number };
/** A gap and three blocks: exactly one can be turned to fit. */
export function makePuzzle(level: number, rng: Rng): Puzzle {
  const pool = POOLS[level] ?? POOLS[1] ?? [];
  const name = pick(rng, pool);
  const piece: Shape = PIECES[name];
  const flat = pick(rng, gapOrientations(piece));
  const [W, H, D] = PACKING.BOX;
  const [w, h, d] = extent(flat);
  const ox = int(rng, 0, W - w);
  const oz = int(rng, 0, D - d);
  const gap = flat.map(([x, y, z]): Cell => [x + ox, y + H - h, z + oz]);
  const decoys: Shape[] = [];
  const twin = mirror(piece);
  if (level >= 3 && !fitsSomehow(twin, piece)) decoys.push(twin);
  for (const other of shuffle(rng, pool)) {
    if (decoys.length >= 2) break;
    const shape: Shape = PIECES[other];
    if (fitsSomehow(shape, piece) || decoys.some((x) => fitsSomehow(shape, x))) continue;
    decoys.push(shape);
  }
  const start = (shape: Shape) =>
    pick(
      rng,
      orientations(shape).filter((o) => !fits(o, gap)),
    );
  const right = start(piece);
  const blocks = shuffle(rng, [right, ...decoys.map(start)]);
  return { gap, blocks, answer: blocks.indexOf(right), moves: movesFor(level) };
}
export type PackingEvent = "packed" | "spilled" | "lifted" | "grounded";
export type PackingState = {
  left: number;
  layers: number;
  puzzle: Puzzle;
  puzzles: number;
  selected: number;
  movesLeft: number;
  /** Counts turns so the scene can animate each one. */
  turns: number;
  lastTurn: { axis: "x" | "y"; dir: 1 | -1 } | null;
  last: { kind: "fit" | "bounce" | "spill"; choice: number; total: number } | null;
  busy: number;
  difficulty: Difficulty;
  score: number;
  answered: number;
  outcome: "packing" | "lifted" | "grounded";
};
export function createPacking(rng: Rng): PackingState {
  const difficulty = createDifficulty();
  const puzzle = makePuzzle(difficulty.level, rng);
  return {
    left: PACKING.DURATION,
    layers: 0,
    puzzle,
    puzzles: 1,
    selected: 0,
    movesLeft: puzzle.moves,
    turns: 0,
    lastTurn: null,
    last: null,
    busy: 0,
    difficulty,
    score: 0,
    answered: 0,
    outcome: "packing",
  };
}
const idle = (s: PackingState) => s.outcome === "packing" && s.busy <= 0;
export function selectBlock(s: PackingState, index: number) {
  if (!idle(s) || !s.puzzle.blocks[index]) return false;
  s.selected = index;
  return true;
}
export function turnBlock(s: PackingState, axis: "x" | "y", dir: 1 | -1) {
  const block = s.puzzle.blocks[s.selected];
  if (!idle(s) || !block) return false;
  s.puzzle.blocks[s.selected] = axis === "y" ? turnY(block, dir) : turnX(block, dir);
  s.turns++;
  s.lastTurn = { axis, dir };
  return true;
}
/** Try the chosen block as it is turned now. A miss bounces out and uses a move. */
export function placeBlock(s: PackingState): "fit" | "bounce" | "spill" | null {
  const block = s.puzzle.blocks[s.selected];
  if (!idle(s) || !block) return null;
  s.answered++;
  if (fits(block, s.puzzle.gap)) {
    const first = s.movesLeft === s.puzzle.moves;
    s.score = Math.min(
      PACKING.MAX_SCORE,
      s.score +
        PACKING.POINTS +
        s.difficulty.level * PACKING.LEVEL_POINTS +
        (first ? PACKING.FIRST_TRY : 0),
    );
    record(s.difficulty, true);
    s.layers++;
    s.busy = PACKING.PLACE_TIME;
    s.last = { kind: "fit", choice: s.selected, total: s.busy };
    return "fit";
  }
  record(s.difficulty, false);
  s.movesLeft--;
  s.busy = PACKING.BOUNCE_TIME;
  if (s.movesLeft > 0) {
    s.last = { kind: "bounce", choice: s.selected, total: s.busy };
    return "bounce";
  }
  // Out of moves: the layer is repacked with a new gap, which costs time.
  s.left = Math.max(0, s.left - PACKING.PENALTY);
  s.last = { kind: "spill", choice: s.selected, total: s.busy };
  return "spill";
}
export function stepPacking(s: PackingState, dt: number, rng: Rng) {
  const events: PackingEvent[] = [];
  if (s.outcome !== "packing") return events;
  s.left = Math.max(0, s.left - dt);
  if (s.busy > 0) {
    s.busy = Math.max(0, s.busy - dt);
    if (s.busy <= 0 && s.last && s.last.kind !== "bounce") {
      events.push(s.last.kind === "fit" ? "packed" : "spilled");
      if (s.layers >= PACKING.LAYERS) {
        s.outcome = "lifted";
        s.score = Math.min(
          PACKING.MAX_SCORE,
          s.score + PACKING.LIFT_BONUS + Math.floor(s.left) * PACKING.SECOND_BONUS,
        );
        events.push("lifted");
        return events;
      }
      s.puzzle = makePuzzle(s.difficulty.level, rng);
      s.puzzles++;
      s.selected = 0;
      s.movesLeft = s.puzzle.moves;
      s.last = null;
    }
  }
  if (s.left <= 0) {
    s.outcome = "grounded";
    events.push("grounded");
  }
  return events;
}
