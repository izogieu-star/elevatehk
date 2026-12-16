// The shared frame every game plugs into: intro, clock, pause, mission meters, result screen and score saving.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { saveGame } from "@/lib/quest.functions";
import { feedback } from "@/lib/feedback";
import { mulberry32, type Rng } from "@/game/sim/questions";
import type { GameId } from "@/game/registry";
import { CAST_META, storyEnding, storyOf } from "@/lib/gameStories";
import { CastPortrait } from "@/components/quest/cast";
import type { StepId } from "@/lib/quest-path";
import { ErrorNotice } from "@/components/quest/shell";
import { Celebration } from "@/components/quest/celebrate";

export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <p className="climb-loading">This game needs 3D graphics, which this device can’t show.</p>
    ) : (
      this.props.children
    );
  }
}
/** What a finished round sends besides its score. `words` feeds the word memory once. */
export type RoundResult = { won: boolean; stage: number; words?: { id: string; ok: boolean }[] };
export function useGameSave(game: GameId, step?: StepId) {
  const save = useServerFn(saveGame);
  const query = useQueryClient();
  const [id, setId] = useState("");
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  const [extra, setExtra] = useState<RoundResult>({ won: false, stage: 1 });
  return {
    mutation,
    begin() {
      mutation.reset();
      const next = crypto.randomUUID();
      setId(next);
      return next;
    },
    /** `result` is remembered so "Retry saving score" sends the same mission outcome. */
    send(score: number, key = id, result = extra) {
      setExtra(result);
      mutation.mutate({ data: { game, score, id: key, ...result, ...(step ? { step } : {}) } });
    },
  };
}
export function Intro({
  icon,
  title,
  children,
  onStart,
  seconds = 60,
  reward = "+5 XP per game per day",
  game,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  onStart: () => void;
  seconds?: number;
  reward?: string;
  /** When set, the intro opens with that game's story card: who needs help, and why. */
  game?: GameId | undefined;
}) {
  const story = game ? storyOf(game) : null;
  return (
    <div className="panel game-intro">
      <span className="game-art">{icon}</span>
      {story && <CastPortrait id={story.hero} compact />}
      <h2>{title}</h2>
      {story && <p className="game-story">{story.intro}</p>}
      {children}
      <p className="game-small">
        {seconds} seconds · Pause anytime · {reward}
      </p>
      <button className="primary-button" onClick={onStart}>
        Start game <Play size={15} />
      </button>
    </div>
  );
}
export function Ending({
  title,
  note,
  score,
  save,
  onAgain,
  game,
  won,
  children,
}: {
  title: string;
  note: string;
  score: number;
  save: ReturnType<typeof useGameSave>;
  onAgain: () => void;
  /** When set with `won`, the result opens with the story's closing line. */
  game?: GameId | undefined;
  won?: boolean | undefined;
  children?: ReactNode;
}) {
  const saved = save.mutation.data;
  const story = game ? storyOf(game) : null;
  return (
    <div className="game-ending lesson-enter" role="status">
      {story && <CastPortrait id={story.hero} compact />}
      {story && <p className="game-story">{storyEnding(game!, won ?? false)}</p>}
      <h2>{title}</h2>
      <p>{note}</p>
      <div className="stat-big">{score}</div>
      <p>Your score</p>
      {children}
      {save.mutation.isPending ? (
        <p>Saving your score…</p>
      ) : saved ? (
        <p className="success-notice">
          {saved.climbed ? "Stone climbed · " : "Score saved · "}+{saved.xp} XP · Best score{" "}
          {saved.best}
        </p>
      ) : (
        <>
          <ErrorNotice
            error={
              save.mutation.error &&
              new Error("Your score couldn’t be saved. Check your connection and try again.")
            }
          />
          <button className="secondary-button" onClick={() => save.send(score)}>
            Retry saving score
          </button>
        </>
      )}
      <button className="primary-button" onClick={onAgain}>
        Play again <ArrowRight size={15} />
      </button>
    </div>
  );
}
/**
 * In development, `window.__wq.sim(seconds)` fast-forwards the running game for checks,
 * and `window.__wq.solve()` plays one right move where a game provides it.
 */
export function useDebugHook(step: (dt: number) => void, state: () => unknown, solve?: () => void) {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const hook = {
      sim(seconds: number) {
        for (let i = 0; i < seconds * 60; i++) step(1 / 60);
        return state();
      },
      solve: () => solve?.(),
      get state() {
        return state();
      },
    };
    (window as unknown as { __wq?: typeof hook }).__wq = hook;
    return () => {
      delete (window as unknown as { __wq?: typeof hook }).__wq;
    };
  }, [step, state, solve]);
}
export type MissionResult = {
  over: boolean;
  won: boolean;
  score: number;
  /** Highest difficulty level reached, saved as mission progress. */
  stage: number;
  bestRun: number;
  /** For word games: the words practised this round, sent once the round is over. */
  words?: { id: string; ok: boolean }[];
};
type Rules<S, H, E extends string> = {
  create: (rng: Rng) => S;
  advance: (s: S, dt: number, rng: Rng) => readonly E[];
  result: (s: S) => MissionResult;
  view: (s: S | null) => H;
  onEvent?: (event: E, api: { celebrate: () => void }) => void;
};
/** Runs one mission game: owns its state, clock, pause, end-of-round saving and on-screen numbers. */
export function useMission<S, H, E extends string>(
  game: GameId,
  rules: Rules<S, H, E>,
  stone?: StepId,
) {
  const latest = useRef(rules);
  latest.current = rules;
  const [phase, setPhase] = useState<"intro" | "playing" | "ended">("intro");
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const [hud, setHud] = useState(() => rules.view(null));
  const [final, setFinal] = useState<MissionResult | null>(null);
  const sim = useRef<S | null>(null);
  const rng = useRef<Rng>(() => 0);
  const pausedRef = useRef(false);
  const ended = useRef(true);
  const key = useRef("");
  const shown = useRef("");
  const save = useGameSave(game, stone);
  const send = useRef(save.send);
  send.current = save.send;
  const celebrate = useCallback(() => setBurst((b) => b + 1), []);
  const sync = useCallback(() => {
    const next = latest.current.view(sim.current);
    const line = JSON.stringify(next);
    if (line === shown.current) return;
    shown.current = line;
    setHud(next);
  }, []);
  const step = useCallback(
    (dt: number) => {
      const s = sim.current;
      if (!s || ended.current || pausedRef.current) return;
      for (const event of latest.current.advance(s, dt, rng.current))
        latest.current.onEvent?.(event, { celebrate });
      const result = latest.current.result(s);
      if (result.over) {
        ended.current = true;
        feedback(result.won ? "complete" : "land");
        if (result.won) celebrate();
        setFinal(result);
        setPhase("ended");
        send.current(result.score, key.current, {
          won: result.won,
          stage: result.stage,
          ...(result.words ? { words: result.words } : {}),
        });
      }
      sync();
    },
    [celebrate, sync],
  );
  /** Apply a player's move, unless the round is paused or over. */
  const act = useCallback(
    <T,>(move: (s: S, rng: Rng) => T): T | null => {
      const s = sim.current;
      if (!s || ended.current || pausedRef.current) return null;
      const out = move(s, rng.current);
      sync();
      return out;
    },
    [sync],
  );
  function start() {
    rng.current = mulberry32(Date.now());
    sim.current = latest.current.create(rng.current);
    key.current = save.begin();
    ended.current = false;
    pausedRef.current = false;
    setPaused(false);
    setFinal(null);
    setPhase("playing");
    feedback("tap");
    sync();
  }
  function togglePause() {
    pausedRef.current = !paused;
    setPaused(!paused);
  }
  const snapshot = useCallback(() => sim.current && { ...sim.current }, []);
  return {
    phase,
    paused,
    ready,
    burst,
    hud,
    final,
    save,
    sim: sim as RefObject<S | null>,
    step,
    act,
    start,
    togglePause,
    snapshot,
    markReady: useCallback(() => setReady(true), []),
  };
}
type Mission = Pick<
  ReturnType<typeof useMission>,
  "phase" | "paused" | "ready" | "burst" | "final" | "save" | "start" | "togglePause"
>;
/** The playing screen shared by the mission games. */
export function MissionLayout({
  m,
  status,
  meters,
  prompt,
  overlay,
  scene,
  loading,
  ending,
  stage,
  children,
  game,
}: {
  m: Mission;
  status: string;
  meters: { label: string; value: number; tone?: "lift" }[];
  prompt?: ReactNode;
  overlay?: ReactNode;
  scene: ReactNode;
  loading: string;
  ending: { title: string; note: string; extra?: ReactNode };
  stage?: HTMLAttributes<HTMLDivElement>;
  children?: ReactNode;
  /** The game's id: shown as a story-progress meter for its journey. */
  game?: GameId | undefined;
}) {
  const playing = m.phase === "playing";
  const story = game ? storyOf(game) : null;
  const progress =
    story && m.final ? Math.min(100, Math.max(8, (m.final.stage / 5) * 100)) : null;
  return (
    <div className="game-play">
      <div className="game-clock">
        <span>{status}</span>
        {playing && (
          <button className="secondary-button" onClick={m.togglePause}>
            {m.paused ? <Play size={13} /> : <Pause size={13} />} {m.paused ? "Resume" : "Pause"}
          </button>
        )}
      </div>
      <div className="game-meters">
        {meters.map((meter) => (
          <label key={meter.label}>
            {meter.label}
            <span className={`game-meter ${meter.tone ?? ""}`}>
              <span style={{ width: `${Math.max(0, Math.min(100, meter.value))}%` }} />
            </span>
          </label>
        ))}
      </div>
      {progress !== null && (
        <label className="game-journey">
          {CAST_META[story!.hero].name}'s journey
          <span className="game-meter lift">
            <span style={{ width: `${progress}%` }} />
          </span>
        </label>
      )}
      {playing && prompt}
      <div
        className="game-stage mission-stage"
        data-scene-ready={m.ready ? "1" : undefined}
        {...stage}
      >
        <SceneBoundary>
          <Suspense fallback={<p className="climb-loading">{loading}</p>}>{scene}</Suspense>
        </SceneBoundary>
        {playing && !m.paused && overlay}
        <Celebration burst={m.burst} />
        {m.paused && <div className="game-veil">Paused. Resume whenever you’re ready.</div>}
        {m.phase === "ended" && (
          <div className="game-veil">
            <Ending
              title={ending.title}
              note={ending.note}
              score={m.final?.score ?? 0}
              save={m.save}
              onAgain={m.start}
              game={game}
              won={m.final?.won}
            >
              <p>
                {m.final?.bestRun
                  ? `Best run: ${m.final.bestRun} right in a row.`
                  : "No run of right answers yet."}
              </p>
              {ending.extra}
            </Ending>
          </div>
        )}
      </div>
      {playing && !m.paused && children}
    </div>
  );
}
/** Number keys and others, only while a round is being played. */
export function useKeys(active: boolean, onKey: (code: string) => boolean) {
  const handler = useRef(onKey);
  handler.current = onKey;
  useEffect(() => {
    if (!active) return;
    const listen = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("button, a, input") &&
        e.code === "Enter"
      )
        return;
      if (handler.current(e.code)) e.preventDefault();
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [active]);
}
