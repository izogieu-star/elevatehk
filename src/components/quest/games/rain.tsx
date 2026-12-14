import { lazy, useCallback } from "react";
import { CloudRain, Delete } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { createRain, stepRain, typeRain, RAIN } from "@/game/sim/rain";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const RainScene = lazy(() => import("@/game/scene/rain-scene"));
export default function RainGame() {
  const m = useMission("rain", {
    create: createRain,
    advance: (s, dt, rng) => stepRain(s, dt, rng),
    result: (s) => ({
      over: s.outcome !== "raining",
      won: s.outcome === "bloom",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? RAIN.DURATION),
      flowers: s?.flowers ?? 0,
      pots: s?.pots ?? RAIN.POTS,
      score: s?.score ?? 0,
      typed: s?.typed ?? "",
      drops: s?.drops.map((d) => d.text).join(", ") ?? "",
      outcome: s?.outcome ?? "raining",
    }),
    onEvent: (event) => {
      if (event === "crack") feedback("crack");
    },
  });
  const { act, sim } = m;
  const press = useCallback(
    (key: string) => {
      const result = act((s) => typeRain(s, key));
      if (!result) return;
      feedback(
        result === "pop"
          ? "pop"
          : result === "golden"
            ? "correct"
            : result === "wrong"
              ? "wrong"
              : "tap",
      );
    },
    [act],
  );
  const solve = useCallback(() => {
    const s = sim.current;
    const drop = s?.drops[0];
    if (!s || !drop) return;
    while (s.typed) press("back");
    for (const digit of String(drop.answer)) press(digit);
  }, [press, sim]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => {
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
    if (digit) press(digit);
    else if (code === "Backspace") press("back");
    else return false;
    return true;
  });
  if (m.phase === "intro")
    return (
      <Intro
        icon={<CloudRain size={40} />}
        title="Rain Garden"
        onStart={m.start}
        seconds={RAIN.DURATION}
      >
        <p>
          <b>Mission:</b> bring all {RAIN.FLOWERS} flowers into bloom before three pots crack.
        </p>
        <p>
          Each raindrop carries a sum. Type its answer and the drop bursts into a shower that grows
          a flower. A drop that reaches the roof cracks a clay pot, and a wrong number makes every
          drop fall faster. A golden ★ drop bursts everything in the sky.
        </p>
        <p className="game-small">
          Use the number buttons or your keyboard. No need to press enter.
        </p>
      </Intro>
    );
  const { hud } = m;
  return (
    <div className="mission-rain">
      <MissionLayout
        m={m}
        status={`${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: `Pots left ${hud.pots} of ${RAIN.POTS}`, value: (hud.pots / RAIN.POTS) * 100 },
          {
            label: `In bloom ${hud.flowers} of ${RAIN.FLOWERS}`,
            value: (hud.flowers / RAIN.FLOWERS) * 100,
            tone: "lift",
          },
        ]}
        scene={<RainScene sim={m.sim} step={m.step} onReady={m.markReady} />}
        loading="Gathering the rain clouds…"
        ending={
          hud.outcome === "bloom"
            ? { title: "In full bloom.", note: "Every flower on the roof opened." }
            : hud.outcome === "cracked"
              ? {
                  title: "Three pots cracked.",
                  note: `${hud.flowers} of ${RAIN.FLOWERS} flowers bloomed. Try again to finish the garden.`,
                }
              : {
                  title: "The rain passed.",
                  note: `${hud.flowers} of ${RAIN.FLOWERS} flowers bloomed before the clouds moved on.`,
                }
        }
      >
        <div className="number-pad" aria-label="Number pad">
          <output aria-live="polite" aria-label={`Sums falling: ${hud.drops}. Typed so far`}>
            {hud.typed || "…"}
          </output>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((digit) => (
            <button key={digit} onClick={() => press(digit)}>
              {digit}
            </button>
          ))}
          <button aria-label="Rub out" onClick={() => press("back")}>
            <Delete size={20} />
          </button>
        </div>
      </MissionLayout>
    </div>
  );
}
