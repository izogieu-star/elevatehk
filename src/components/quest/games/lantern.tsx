import { lazy, useCallback } from "react";
import { Lamp } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { answerLantern, createLantern, stepLantern, LANTERN, COLOURS } from "@/game/sim/lantern";
import { patternUrl } from "@/game/scene/patterns";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const LanternScene = lazy(() => import("@/game/scene/lantern-scene"));
export default function LanternGame() {
  const m = useMission("lantern", {
    create: createLantern,
    advance: (s, dt) => stepLantern(s, dt),
    result: (s) => ({
      over: s.outcome !== "hanging",
      won: s.outcome === "lit",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? LANTERN.DURATION),
      hung: s?.hung ?? 0,
      score: s?.score ?? 0,
      rule: s?.row.rule ?? "ink",
      target: s?.row.target ?? 0,
      lamps: s?.row.lamps ?? [],
      flips: s?.flips ?? 0,
    }),
  });
  const { act, sim } = m;
  const pick = useCallback(
    (choice: number) => {
      const result = act((s, rng) => answerLantern(s, choice, rng));
      if (!result) return;
      feedback(result === "drop" ? "wrong" : "lift");
      if (result === "flip") feedback("step");
    },
    [act],
  );
  const solve = useCallback(() => {
    const s = sim.current;
    if (s) pick(s.row.answer);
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
        icon={<Lamp size={40} />}
        title="Lantern Bridge"
        onStart={m.start}
        seconds={LANTERN.DURATION}
      >
        <p>
          <b>Mission:</b> hang {LANTERN.LANTERNS} lanterns to light the bridge for the parade.
        </p>
        <p>
          Each lantern shows a colour word painted in a colour that may not match. Follow the sign:
          first hang by the <b>colour</b>, then, when the sign flips, hang by the <b>word</b>. A
          wrong lantern slips into the gorge and costs {LANTERN.PENALTY} seconds.
        </p>
        <div className="ink-key" aria-label="Each colour has its own pattern">
          {COLOURS.map((c, i) => (
            <span key={c.name}>
              <i className="swatch" style={{ backgroundImage: `url(${patternUrl(i)})` }} />
              {c.name.toLowerCase()} · {c.pattern}
            </span>
          ))}
        </div>
        <p className="game-small">Tap a lantern, or press 1 to 4.</p>
      </Intro>
    );
  const { hud } = m;
  const twin = COLOURS[hud.target];
  return (
    <MissionLayout
      m={m}
      status={`${hud.seconds}s left · Score ${hud.score}`}
      meters={[
        { label: "Time left", value: (hud.seconds / LANTERN.DURATION) * 100 },
        {
          label: `Lanterns lit ${hud.hung} of ${LANTERN.LANTERNS}`,
          value: (hud.hung / LANTERN.LANTERNS) * 100,
          tone: "lift",
        },
      ]}
      prompt={
        <div className={`rule-sign ${hud.rule}`} key={`${hud.rule}${hud.flips}`} aria-live="polite">
          <span className="tiny-tag">HANG BY {hud.rule === "ink" ? "COLOUR" : "WORD"}</span>
          {hud.rule === "ink" ? (
            <b>
              <i className="swatch" style={{ backgroundImage: `url(${patternUrl(hud.target)})` }} />
              {twin?.name.toLowerCase()} · {twin?.pattern}
            </b>
          ) : (
            <b>the word “{twin?.name}”</b>
          )}
        </div>
      }
      scene={<LanternScene sim={m.sim} step={m.step} onPick={pick} onReady={m.markReady} />}
      loading="Stringing the rope…"
      ending={
        m.final?.won
          ? { title: "The bridge is lit.", note: "The parade can cross." }
          : {
              title: "Still a little dark.",
              note: `${hud.hung} of ${LANTERN.LANTERNS} lanterns were hung. Try again to light the bridge.`,
            }
      }
    >
      <div className="sr-only">
        {hud.lamps.map((lamp, i) => (
          <button key={i} onClick={() => pick(i)}>
            Lantern {i + 1}: the word {COLOURS[lamp.word]?.name} painted in{" "}
            {COLOURS[lamp.ink]?.name.toLowerCase()} with {COLOURS[lamp.ink]?.pattern}
          </button>
        ))}
      </div>
    </MissionLayout>
  );
}
