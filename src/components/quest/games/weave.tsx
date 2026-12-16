import { lazy, useCallback } from "react";
import { Lightbulb, Shuffle, Sparkles } from "lucide-react";
import { feedback } from "@/lib/feedback";
import {
  backspace,
  canHint,
  createWeave,
  hint,
  mix,
  noteText,
  release,
  slots,
  stepWeave,
  touch,
  traced,
  typeLetter,
  WEAVE,
} from "@/game/sim/weave";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
import { InfoTip } from "../info-tip";
const WeaveScene = lazy(() => import("@/game/scene/weave-scene"));
/** Star Weave: join letters on a wheel into words; each cleared wheel brings a harder one. */
export default function WeaveGame() {
  const m = useMission("weave", {
    create: createWeave,
    advance: stepWeave,
    result: (s) => ({
      over: s.outcome !== "weaving",
      won: s.lit >= WEAVE.GOAL,
      score: s.score,
      stage: s.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? WEAVE.DURATION),
      score: s?.score ?? 0,
      level: s?.level ?? 1,
      lit: s?.lit ?? 0,
      woven: s?.woven ?? 0,
      bonus: s?.bonus.length ?? 0,
      slots: s ? slots(s) : [],
      letters: s?.letters ?? [],
      word: s ? traced(s) : "",
      note: s?.note ? noteText(s.note) : "",
      canHint: s ? canHint(s) : false,
    }),
    onEvent: (event, { celebrate }) => {
      if (event !== "lit") return;
      feedback("step");
      celebrate();
    },
  });
  const { act, sim } = m;
  const join = useCallback(
    (index: number) => {
      if (act((s) => touch(s, index))) feedback("tap");
    },
    [act],
  );
  const drop = useCallback(() => {
    const verdict = act(release);
    if (!verdict) return;
    feedback(
      verdict === "word"
        ? "correct"
        : verdict === "bonus"
          ? "pop"
          : verdict === "miss"
            ? "wrong"
            : "click",
    );
  }, [act]);
  const useHint = useCallback(() => {
    if (act(hint)) feedback("click");
  }, [act]);
  const shuffle = useCallback(() => {
    if (act(mix)) feedback("hop");
  }, [act]);
  const solve = useCallback(() => {
    const s = sim.current;
    const word = s?.wheel.targets.find((t) => !s.found.includes(t));
    if (!s || !word) return;
    act((x) => {
      x.trace = [];
      for (const letter of word) typeLetter(x, letter);
    });
    drop();
  }, [act, drop, sim]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => {
    if (code === "Enter") drop();
    else if (code === "Backspace") act(backspace);
    else if (code === "Escape") act((s) => void (s.trace = []));
    else if (/^Key[A-Z]$/.test(code)) {
      if (act((s) => typeLetter(s, code.slice(3)))) feedback("tap");
    } else return false;
    return true;
  });
  if (m.phase === "intro")
    return (
      <Intro
        icon={<Sparkles size={40} />}
        title="Star Weave"
        onStart={m.start}
        seconds={WEAVE.DURATION}
        game="weave"
      >
        <p>
          <b>Mission:</b> weave words to light {WEAVE.GOAL} constellations before dawn.{" "}
          <InfoTip label="How to play Star Weave">
            <b>How to play</b>
            <span>
              Drag a line through the letters and let go to make a word of {WEAVE.MIN_LETTERS}{" "}
              letters or more. Fill every slot to light the constellation: the next wheel has more
              letters. Other real words count as bonus words. On a keyboard, type the letters and
              press Enter.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  const { hud } = m;
  return (
    <div className="mission-weave">
      <MissionLayout
        m={m}
        game="weave"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / WEAVE.DURATION) * 100 },
          {
            label: `Constellations ${hud.lit}${hud.lit < WEAVE.GOAL ? ` of ${WEAVE.GOAL}` : ""}`,
            value: (hud.lit / WEAVE.GOAL) * 100,
            tone: "lift",
          },
        ]}
        prompt={
          <div className="weave-slots" role="list" aria-label="Words to find">
            {hud.slots.map((slot, i) => (
              <span
                key={`${hud.lit}-${i}`}
                role="listitem"
                className={slot.found ? "found" : ""}
                aria-label={
                  slot.found
                    ? `Found: ${slot.letters.join("")}`
                    : `${slot.letters.length}-letter word, not found yet`
                }
              >
                {slot.letters.map((letter, j) => (
                  <i key={j} aria-hidden="true">
                    {letter}
                  </i>
                ))}
              </span>
            ))}
          </div>
        }
        scene={
          <WeaveScene
            sim={m.sim}
            step={m.step}
            onTouch={join}
            onRelease={drop}
            onReady={m.markReady}
          />
        }
        loading="Scattering the stars…"
        stage={{ onPointerUp: drop, onPointerCancel: drop }}
        ending={
          m.final?.won
            ? {
                title: "The sky is lit.",
                note: `${hud.lit} constellations · ${hud.woven} words woven.`,
              }
            : {
                title: "Dawn came first.",
                note: `${hud.lit} of ${WEAVE.GOAL} constellations · ${hud.woven} words woven.`,
              }
        }
      >
        <div className="weave-tools">
          <button className="secondary-button" onClick={useHint} disabled={!hud.canHint}>
            <Lightbulb size={15} /> Hint −{WEAVE.HINT_COST}
          </button>
          <InfoTip label="About hints">
            <b>Hints cost points</b>
            <span>
              A hint shows the next letter of a word and takes {WEAVE.HINT_COST} points, so you need{" "}
              {WEAVE.HINT_COST} to use one.
            </span>
          </InfoTip>
          <button className="secondary-button" onClick={shuffle}>
            <Shuffle size={15} /> Shuffle
          </button>
          <span className="weave-bonus">Bonus words {hud.bonus}</span>
        </div>
        <p className="sr-only" aria-live="polite">
          {hud.note}
        </p>
        <div className="sr-only">
          {hud.letters.map((letter, i) => (
            <button key={i} onClick={() => join(i)}>
              Add letter {letter.toUpperCase()}
            </button>
          ))}
          <button onClick={drop}>Finish word {hud.word}</button>
        </div>
      </MissionLayout>
    </div>
  );
}
