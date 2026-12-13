import { lazy, useCallback } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, TramFront } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { createTram, stepTram, toggleGate, APPROACHES, TRAM } from "@/game/sim/tram";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const TramScene = lazy(() => import("@/game/scene/tram-scene"));
const ARROWS = [ArrowUp, ArrowRight, ArrowDown, ArrowLeft];
const KEYS = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
export default function TramGame() {
  const m = useMission("tram", {
    create: () => createTram(),
    advance: (s, dt, rng) => stepTram(s, dt, rng),
    result: (s) => ({
      over: s.outcome !== "running",
      won: s.outcome === "cleared",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? TRAM.DURATION),
      through: s?.through ?? 0,
      chances: s?.chances ?? TRAM.CHANCES,
      score: s?.score ?? 0,
      gates: s?.gates.join() ?? "true,true,true,true",
      waiting: [0, 1, 2, 3].map(
        (a) => s?.trams.filter((t) => t.from === a && !t.through).length ?? 0,
      ),
      outcome: s?.outcome ?? "running",
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "bump") feedback("bump");
      else if (event === "through") {
        feedback("gem");
        celebrate();
      }
    },
  });
  const { act, sim } = m;
  const gate = useCallback(
    (approach: number) => {
      if (act((s) => toggleGate(s, approach))) feedback("click");
    },
    [act],
  );
  /** For checks: let one line run at a time, switching only when the crossing is empty. */
  const solve = useCallback(() => {
    const s = sim.current;
    if (!s) return;
    const busy = s.trams.filter((t) => t.d < TRAM.STOP && t.d > -TRAM.BOX - 0.2);
    const want = busy[0] ? busy[0].from % 2 : Math.floor((TRAM.DURATION - s.left) / 2.5) % 2;
    for (let a = 0; a < 4; a++) if (s.gates[a] !== (a % 2 === want)) toggleGate(s, a);
  }, [sim]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => {
    const approach = KEYS.indexOf(code);
    if (approach < 0) return false;
    gate(approach);
    return true;
  });
  if (m.phase === "intro")
    return (
      <Intro
        icon={<TramFront size={40} />}
        title="Tram Junction"
        onStart={m.start}
        seconds={TRAM.DURATION}
      >
        <p>
          <b>Mission:</b> get {TRAM.GOAL} trams through the crossing without a bump.
        </p>
        <p>
          The signals have failed and every gate is stuck open. Tap a road to shut or open its gate.
          Trams wait at a shut gate. Two trams from crossing roads on the junction together bump,
          and three bumps close the line. Trams on the same road pass each other safely.
        </p>
        <p className="game-small">Tap a road, use the four buttons, or press the arrow keys.</p>
      </Intro>
    );
  const { hud } = m;
  const open = hud.gates.split(",").map((g) => g === "true");
  return (
    <MissionLayout
      m={m}
      status={`${hud.seconds}s left · Score ${hud.score}`}
      meters={[
        {
          label: `Chances left ${hud.chances} of ${TRAM.CHANCES}`,
          value: (hud.chances / TRAM.CHANCES) * 100,
        },
        {
          label: `Through ${Math.min(hud.through, TRAM.GOAL)} of ${TRAM.GOAL}`,
          value: (hud.through / TRAM.GOAL) * 100,
          tone: "lift",
        },
      ]}
      scene={<TramScene sim={m.sim} step={m.step} onGate={gate} onReady={m.markReady} />}
      loading="Laying the tracks…"
      ending={
        hud.outcome === "cleared"
          ? { title: "Junction cleared.", note: "Every tram rolled through safely." }
          : hud.outcome === "closed"
            ? {
                title: "Line closed for checks.",
                note: `Three bumps. ${hud.through} of ${TRAM.GOAL} trams got through. Try again.`,
              }
            : {
                title: "Rush hour is over.",
                note: `${hud.through} of ${TRAM.GOAL} trams got through in time. Try again.`,
              }
      }
    >
      <div className="gate-pad">
        {APPROACHES.map((name, a) => {
          const Arrow = ARROWS[a] ?? ArrowUp;
          return (
            <button
              key={name}
              className={open[a] ? "open" : "shut"}
              aria-pressed={!open[a]}
              aria-label={`${name} gate: ${open[a] ? "open" : "shut"}, ${hud.waiting[a] ?? 0} trams on this road`}
              onClick={() => gate(a)}
            >
              <Arrow size={18} />
              <span>
                <b>{name}</b>
                {open[a] ? "GO" : "STOP"}
              </span>
            </button>
          );
        })}
      </div>
    </MissionLayout>
  );
}
