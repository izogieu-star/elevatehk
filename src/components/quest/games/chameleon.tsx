import { lazy, useCallback } from "react";
import { Palette } from "lucide-react";
import { feedback } from "@/lib/feedback";
import {
  answerChameleon,
  createChameleon,
  stepChameleon,
  CHAMELEON,
  COLOURS,
} from "@/game/sim/chameleon";
import { patternUrl } from "@/game/scene/patterns";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const ChameleonScene = lazy(() => import("@/game/scene/chameleon-scene"));
export default function ChameleonGame() {
  const m = useMission("chameleon", {
    create: createChameleon,
    advance: (s, dt) => stepChameleon(s, dt),
    result: (s) => ({
      over: s.outcome !== "crossing",
      won: s.outcome === "across",
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? CHAMELEON.DURATION),
      hops: s?.hops ?? 0,
      score: s?.score ?? 0,
      rule: s?.row.rule ?? "ink",
      target: s?.row.target ?? 0,
      pads: s?.row.pads ?? [],
      flips: s?.flips ?? 0,
    }),
  });
  const { act, sim } = m;
  const pick = useCallback(
    (choice: number) => {
      const result = act((s, rng) => answerChameleon(s, choice, rng));
      if (!result) return;
      feedback(result === "sink" ? "splash" : "hop");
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
        icon={<Palette size={40} />}
        title="Chameleon Crossing"
        onStart={m.start}
        seconds={CHAMELEON.DURATION}
      >
        <p>
          <b>Mission:</b> get the chameleon across the river.
        </p>
        <p>
          Each lily pad shows a colour word printed in an ink that may not match. Follow the sign:
          first match the <b>ink</b>, then, when the sign flips, match the <b>word</b>. A wrong pad
          sinks and costs {CHAMELEON.PENALTY} seconds.
        </p>
        <div className="ink-key" aria-label="Each ink has its own pattern">
          {COLOURS.map((c, i) => (
            <span key={c.name}>
              <i className="swatch" style={{ backgroundImage: `url(${patternUrl(i)})` }} />
              {c.name.toLowerCase()} · {c.pattern}
            </span>
          ))}
        </div>
        <p className="game-small">Tap a pad, or press 1 to 4.</p>
      </Intro>
    );
  const { hud } = m;
  const twin = COLOURS[hud.target];
  return (
    <MissionLayout
      m={m}
      status={`${hud.seconds}s left · Score ${hud.score}`}
      meters={[
        { label: "Time left", value: (hud.seconds / CHAMELEON.DURATION) * 100 },
        {
          label: `Across the river ${hud.hops} of ${CHAMELEON.HOPS}`,
          value: (hud.hops / CHAMELEON.HOPS) * 100,
          tone: "lift",
        },
      ]}
      prompt={
        <div className={`rule-sign ${hud.rule}`} key={`${hud.rule}${hud.flips}`} aria-live="polite">
          <span className="tiny-tag">MATCH THE {hud.rule === "ink" ? "INK" : "WORD"}</span>
          {hud.rule === "ink" ? (
            <b>
              <i className="swatch" style={{ backgroundImage: `url(${patternUrl(hud.target)})` }} />
              {twin?.name.toLowerCase()} ink · {twin?.pattern}
            </b>
          ) : (
            <b>the word “{twin?.name}”</b>
          )}
        </div>
      }
      scene={<ChameleonScene sim={m.sim} step={m.step} onPick={pick} onReady={m.markReady} />}
      loading="Floating the lily pads…"
      ending={
        m.final?.won
          ? { title: "Safely across.", note: "The chameleon reached the far bank." }
          : {
              title: "Resting midstream.",
              note: `The chameleon made ${hud.hops} of ${CHAMELEON.HOPS} hops. Try again to reach the bank.`,
            }
      }
    >
      <div className="sr-only">
        {hud.pads.map((pad, i) => (
          <button key={i} onClick={() => pick(i)}>
            Pad {i + 1}: the word {COLOURS[pad.word]?.name} in{" "}
            {COLOURS[pad.ink]?.name.toLowerCase()} {COLOURS[pad.ink]?.pattern} ink
          </button>
        ))}
      </div>
    </MissionLayout>
  );
}
