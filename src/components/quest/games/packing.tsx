import { lazy, useCallback, useRef } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Package } from "lucide-react";
import { feedback } from "@/lib/feedback";
import {
  createPacking,
  fits,
  placeBlock,
  selectBlock,
  stepPacking,
  turnBlock,
  turnX,
  turnY,
  PACKING,
  type Shape,
} from "@/game/sim/packing";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const PackingScene = lazy(() => import("@/game/scene/packing-scene"));
const SWIPE = 28;
export default function PackingGame() {
  const m = useMission("packing", {
    create: createPacking,
    advance: stepPacking,
    result: (s) => ({
      over: s.outcome !== "packing",
      won: s.outcome === "lifted",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? PACKING.DURATION),
      layers: s?.layers ?? 0,
      score: s?.score ?? 0,
      selected: s?.selected ?? 0,
      moves: s?.movesLeft ?? 0,
      busy: (s?.busy ?? 0) > 0,
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "packed") celebrate();
    },
  });
  const { act, sim } = m;
  const select = useCallback(
    (index: number) => {
      if (act((s) => selectBlock(s, index))) feedback("tap");
    },
    [act],
  );
  const turn = useCallback(
    (axis: "x" | "y", dir: 1 | -1) => {
      if (act((s) => turnBlock(s, axis, dir))) feedback("tap");
    },
    [act],
  );
  const place = useCallback(() => {
    const result = act((s) => placeBlock(s));
    if (result) feedback(result === "fit" ? "click" : result === "bounce" ? "wrong" : "splash");
  }, [act]);
  const solve = useCallback(() => {
    const s = sim.current;
    if (!s || s.busy > 0) return;
    // Find the turns that make the right block match the gap, then make them as a player would.
    const queue: { shape: Shape; path: ("x" | "y")[] }[] = [
      { shape: s.puzzle.blocks[s.puzzle.answer] ?? [], path: [] },
    ];
    select(s.puzzle.answer);
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (fits(next.shape, s.puzzle.gap)) {
        next.path.forEach((axis) => turn(axis, 1));
        place();
        return;
      }
      if (next.path.length > 5) continue;
      queue.push(
        { shape: turnX(next.shape), path: [...next.path, "x"] },
        { shape: turnY(next.shape), path: [...next.path, "y"] },
      );
    }
  }, [sim, select, turn, place]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => {
    const block = ["Digit1", "Digit2", "Digit3"].indexOf(code);
    if (block >= 0) select(block);
    else if (code === "ArrowLeft") turn("y", -1);
    else if (code === "ArrowRight") turn("y", 1);
    else if (code === "ArrowUp") turn("x", -1);
    else if (code === "ArrowDown") turn("x", 1);
    else if (code === "Enter" || code === "Space") place();
    else return false;
    return true;
  });
  const drag = useRef<{ x: number; y: number } | null>(null);
  if (m.phase === "intro")
    return (
      <Intro
        icon={<Package size={40} />}
        title="Parcel Packing"
        onStart={m.start}
        seconds={PACKING.DURATION}
      >
        <p>
          <b>Mission:</b> pack the drone’s crate so it can lift off.
        </p>
        <p>
          Each crate layer has a gap. Only one of the three blocks fits it. Choose a block, turn it
          until it matches the gap, and drop it in. A block that doesn’t fit bounces out and uses up
          a move.
        </p>
        <p className="game-small">
          Tap a block to choose it, swipe to turn it, tap the crate to place it. Keys: 1 to 3, arrow
          keys, Enter.
        </p>
      </Intro>
    );
  const { hud } = m;
  return (
    <MissionLayout
      m={m}
      status={`${hud.seconds}s left · Score ${hud.score} · Moves left ${hud.moves}`}
      meters={[
        { label: "Time left", value: (hud.seconds / PACKING.DURATION) * 100 },
        {
          label: `Layers packed ${hud.layers} of ${PACKING.LAYERS}`,
          value: (hud.layers / PACKING.LAYERS) * 100,
          tone: "lift",
        },
      ]}
      scene={
        <PackingScene
          sim={m.sim}
          step={m.step}
          onSelect={select}
          onPlace={place}
          onReady={m.markReady}
        />
      }
      loading="Fetching the drone…"
      stage={{
        onPointerDown: (e) => {
          drag.current = { x: e.clientX, y: e.clientY };
        },
        onPointerUp: (e) => {
          const from = drag.current;
          drag.current = null;
          if (!from) return;
          const dx = e.clientX - from.x;
          const dy = e.clientY - from.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
          if (Math.abs(dx) > Math.abs(dy)) turn("y", dx > 0 ? 1 : -1);
          else turn("x", dy > 0 ? 1 : -1);
        },
      }}
      ending={
        m.final?.won
          ? { title: "Lift-off.", note: "Every layer is packed and the drone is on its way." }
          : {
              title: "Still on the pad.",
              note: `${hud.layers} of ${PACKING.LAYERS} layers were packed. Try again to send the drone off.`,
            }
      }
    >
      <div className="pack-controls">
        <div className="pack-row three" role="group" aria-label="Choose a block">
          {[0, 1, 2].map((i) => (
            <button key={i} aria-pressed={hud.selected === i} onClick={() => select(i)}>
              Block {i + 1}
            </button>
          ))}
        </div>
        <div className="pack-row four" role="group" aria-label="Turn the chosen block">
          <button aria-label="Turn left" onClick={() => turn("y", -1)}>
            <ArrowLeft size={20} />
          </button>
          <button aria-label="Turn right" onClick={() => turn("y", 1)}>
            <ArrowRight size={20} />
          </button>
          <button aria-label="Tip back" onClick={() => turn("x", -1)}>
            <ArrowUp size={20} />
          </button>
          <button aria-label="Tip forward" onClick={() => turn("x", 1)}>
            <ArrowDown size={20} />
          </button>
        </div>
        <button className="primary-button" onClick={place} disabled={hud.busy}>
          Place block {hud.selected + 1}
        </button>
      </div>
    </MissionLayout>
  );
}
