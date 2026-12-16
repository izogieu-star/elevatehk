import { lazy, useCallback, type ReactNode } from "react";
import { Layers } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { angelLine } from "@/lib/guides";
import { AngelCheer } from "../guide";
import {
  createMatch,
  multiplier,
  recap,
  stepMatch,
  tapMatch,
  MATCH,
  MATCH_GENTLE,
  type MatchWord,
  type Side,
} from "@/game/sim/match";
import type { StepId } from "@/lib/quest-path";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
const MatchScene = lazy(() => import("@/game/scene/match-scene"));
const KEYS = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8"];
/**
 * Word Match. In the games hall the clock decides; as a staircase stone (`step` and `goal`)
 * the sprint is won by clearing `goal` pairs, which climbs the stone.
 */
export default function MatchGame({
  words,
  step,
  goal,
  after,
  gentle = false,
}: {
  words: readonly MatchWord[];
  step?: StepId;
  goal?: number;
  after?: ReactNode;
  /** Primary pool: fewer tiles and a softer penalty. */
  gentle?: boolean | undefined;
}) {
  const target = goal ?? null;
  const m = useMission(
    "match",
    {
      create: (rng) => createMatch(words, rng, target, gentle),
      advance: (s, dt, rng) => stepMatch(s, dt, rng),
      result: (s) => ({
        over: s.outcome !== "matching",
        won: s.goal === null ? s.pairs > 0 : s.outcome === "cleared",
        score: s.score,
        stage: 1,
        bestRun: s.bestCombo,
        ...(s.outcome !== "matching"
          ? {
              words: s.words.flatMap((w, i) => {
                const t = s.tally[i];
                return t && t.hits + t.misses > 0 ? [{ id: w.id, ok: t.misses === 0 }] : [];
              }),
            }
          : {}),
      }),
      view: (s) => ({
        seconds: Math.ceil(s?.left ?? MATCH.DURATION),
        pairs: s?.pairs ?? 0,
        score: s?.score ?? 0,
        combo: s?.combo ?? 0,
        tiles: s
          ? s.columns.map((column) => column.map((t) => (t && t.state === "idle" ? t.word : null)))
          : [],
        picked: s?.pick ? `${s.pick.side}${s.pick.slot}` : "",
        recap: s && s.outcome !== "matching" ? recap(s) : null,
      }),
    },
    step,
  );
  const { act, sim } = m;
  const tap = useCallback(
    (side: Side, slot: number) => {
      const result = act((s) => tapMatch(s, side, slot));
      if (!result) return;
      feedback(result === "match" ? "pair" : result === "miss" ? "wrong" : "tap");
    },
    [act],
  );
  const solve = useCallback(() => {
    const s = sim.current;
    if (!s) return;
    const left = s.columns[0].findIndex((t) => t?.state === "idle");
    const word = s.columns[0][left]?.word;
    const right = s.columns[1].findIndex((t) => t?.state === "idle" && t.word === word);
    if (left < 0 || right < 0) return;
    if (s.pick) tap(s.pick.side, s.pick.slot);
    tap(0, left);
    tap(1, right);
  }, [sim, tap]);
  useDebugHook(m.step, m.snapshot, solve);
  const rows = Math.min(gentle ? MATCH_GENTLE.ROWS : MATCH.ROWS, words.length);
  useKeys(m.phase === "playing", (code) => {
    const n = KEYS.indexOf(code);
    if (n < 0 || n >= rows * 2) return false;
    tap(n < rows ? 0 : 1, n % rows);
    return true;
  });
  if (m.phase === "intro")
    return (
      <Intro
        icon={<Layers size={40} />}
        title={step ? "Match sprint" : "Word Match"}
        onStart={m.start}
        seconds={MATCH.DURATION}
        reward={step ? "Clear the goal to climb this stone" : "+5 XP per game per day"}
        game="match"
      >
        <p>
          <b>Mission:</b>{" "}
          {target
            ? `snap ${target} pairs together before the clock runs out.`
            : "snap as many pairs together as you can before the clock runs out."}
        </p>
        <p>
          Tap a word, then tap its meaning. Right pairs melt away and new ones float in. Three in a
          row raises your combo, up to ×{MATCH.MAX_MULT}. A wrong pair breaks the combo and costs{" "}
          {MATCH.PENALTY} seconds.
        </p>
        <p className="game-small">
          Tap the stones, or press 1 to {rows} for words and {rows + 1} to {rows * 2} for meanings.
        </p>
      </Intro>
    );
  const { hud } = m;
  const mult = multiplier(Math.max(1, hud.combo + 1));
  const done = hud.recap;
  return (
    <MissionLayout
      m={m}
      game="match"
      status={`${hud.seconds}s left · Score ${hud.score}${hud.combo > 1 ? ` · ${hud.combo} in a row` : ""}`}
      meters={[
        { label: "Time left", value: (hud.seconds / MATCH.DURATION) * 100 },
        target
          ? {
              label: `Pairs ${Math.min(hud.pairs, target)} of ${target}`,
              value: (hud.pairs / target) * 100,
              tone: "lift",
            }
          : { label: `Combo ×${mult}`, value: (mult / MATCH.MAX_MULT) * 100, tone: "lift" },
      ]}
      scene={<MatchScene sim={m.sim} step={m.step} onTap={tap} onReady={m.markReady} />}
      loading="Floating the stones…"
      ending={{
        ...(m.final?.won
          ? {
              title: target ? "Sprint cleared." : "Nicely matched.",
              note: `${hud.pairs} pairs snapped together.`,
            }
          : {
              title: "Time’s up.",
              note: target
                ? `${hud.pairs} of ${target} pairs. One more go will get you up this stone.`
                : "No pairs this time. The stones will be waiting.",
            }),
        extra: (
          <>
            {done && (
              <p className="game-recap">
                {done.practised} words practised · {done.accuracy}% accurate
                {done.review ? ` · One to review: “${done.review}”` : " · Nothing to review"}
              </p>
            )}
            {!!target && m.final?.won && <AngelCheer {...angelLine("stone")} />}
            {after}
          </>
        ),
      }}
    >
      <div className="sr-only">
        {hud.tiles.flatMap((column, side) =>
          column.map((word, slot) =>
            word === null ? null : (
              <button
                key={`${side}${slot}`}
                aria-pressed={hud.picked === `${side}${slot}`}
                onClick={() => tap(side === 0 ? 0 : 1, slot)}
              >
                {side === 0 ? `Word: ${words[word]?.word}` : `Meaning: ${words[word]?.meaning}`}
              </button>
            ),
          ),
        )}
      </div>
    </MissionLayout>
  );
}
