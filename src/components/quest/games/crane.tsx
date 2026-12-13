import { lazy, useCallback } from "react";
import { Container } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { answerCrane, createCrane, stepCrane, CRANE } from "@/game/sim/crane";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const CraneScene = lazy(() => import("@/game/scene/crane-scene"));
export default function CraneGame() {
  const m = useMission("crane", {
    create: createCrane,
    advance: stepCrane,
    result: (s) => ({
      over: s.outcome !== "loading",
      won: s.outcome === "full",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? CRANE.DURATION),
      loaded: s?.loaded ?? 0,
      score: s?.score ?? 0,
      text: s?.problem.text ?? "",
      options: s?.problem.options ?? [],
      sunk: s?.problem.sunk ?? [],
      busy: !!s?.swing,
    }),
    onEvent: (event, { celebrate }) => {
      if (event !== "loaded") return;
      feedback("clunk");
      celebrate();
    },
  });
  const { act, sim } = m;
  const pick = useCallback(
    (choice: number) => {
      const result = act((s) => answerCrane(s, choice));
      if (result) feedback(result === "load" ? "correct" : "splash");
    },
    [act],
  );
  const solve = useCallback(() => {
    const s = sim.current;
    if (s) pick(s.problem.options.indexOf(s.problem.answer));
  }, [pick, sim]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => {
    const choice = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(code);
    if (choice < 0) return false;
    pick(choice);
    return true;
  });
  if (m.phase === "intro")
    return (
      <Intro
        icon={<Container size={40} />}
        title="Cargo Crane"
        onStart={m.start}
        seconds={CRANE.DURATION}
      >
        <p>
          <b>Mission:</b> load every container before the tide takes the ship.
        </p>
        <p>
          Each place on deck shows a sum. Tap the floating crate with the right answer and the crane
          swings it aboard. A wrong crate slips into the harbour and costs you {CRANE.PENALTY}{" "}
          seconds.
        </p>
        <p className="game-small">Tap a crate or an answer button, or press 1 to 4.</p>
      </Intro>
    );
  const { hud } = m;
  return (
    <MissionLayout
      m={m}
      status={`${hud.seconds}s until the tide · Score ${hud.score}`}
      meters={[
        { label: "Tide coming in", value: 100 - (hud.seconds / CRANE.DURATION) * 100 },
        {
          label: `On board ${hud.loaded} of ${CRANE.SLOTS}`,
          value: (hud.loaded / CRANE.SLOTS) * 100,
          tone: "lift",
        },
      ]}
      prompt={
        <div className="game-prompt compact" aria-live="polite">
          <span className="tiny-tag">
            CONTAINER {Math.min(hud.loaded + 1, CRANE.SLOTS)} OF {CRANE.SLOTS}
          </span>
          <p>{hud.text} = ?</p>
        </div>
      }
      scene={<CraneScene sim={m.sim} step={m.step} onPick={pick} onReady={m.markReady} />}
      loading="Bringing the ship alongside…"
      ending={
        m.final?.won
          ? { title: "Fully loaded.", note: "Every container was aboard before the ship sailed." }
          : {
              title: "The tide turned.",
              note: `The ship sailed with ${hud.loaded} of ${CRANE.SLOTS} containers. Try again to fill it.`,
            }
      }
    >
      <div className="game-answer">
        <div className="game-options four">
          {hud.options.map((value, i) => (
            <button key={i} onClick={() => pick(i)} disabled={hud.sunk[i] || hud.busy}>
              <span>{i + 1}</span>
              {hud.sunk[i] ? "sunk" : value}
            </button>
          ))}
        </div>
      </div>
    </MissionLayout>
  );
}
