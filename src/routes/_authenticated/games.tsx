import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Bird,
  ChevronLeft,
  ChevronRight,
  Gem,
  Pause,
  Play,
} from "lucide-react";
import { accountOptions, contentOptions, statsOf } from "@/lib/quest-queries";
import { saveGame } from "@/lib/quest.functions";
import { feedback } from "@/lib/feedback";
import { mulberry32, type QuizWord, type Rng } from "@/game/sim/questions";
import { createRunner, currentGate, steer, stepRunner, type RunnerState } from "@/game/sim/runner";
import { answerGlide, createGlide, stepGlide, type GlideState } from "@/game/sim/glide";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { Celebration } from "@/components/quest/celebrate";
import { pageHead } from "@/lib/head";
const RunnerScene = lazy(() => import("@/game/scene/runner-scene"));
const GlideScene = lazy(() => import("@/game/scene/glide-scene"));
type GameId = "runner" | "glide";
export const Route = createFileRoute("/_authenticated/games")({
  validateSearch: z.object({ game: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentOptions()),
  head: () => pageHead("Games in the sky"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "Games could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Game not found.</p>,
  component: Games,
});
function Games() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const { data: content } = useSuspenseQuery(contentOptions());
  const stats = statsOf(account);
  const { game } = Route.useSearch();
  const selected = game === "runner" || game === "glide" ? game : null;
  return (
    <Shell active="Games" signedIn xp={stats.xp} streak={stats.streak}>
      {selected ? (
        <div className="game-board">
          <Link to="/games" className="text-button game-back">
            <ArrowLeft size={14} />
            All games
          </Link>
          {selected === "runner" ? (
            <RunnerGame words={content.words} />
          ) : (
            <GlideGame words={content.words} />
          )}
        </div>
      ) : (
        <>
          <SectionTitle
            eyebrow="A PLAYFUL LITTLE PAUSE"
            title="Play with your words."
            description="Two quick games above the clouds, built from the words you’re learning."
          />
          <div className="game-selection">
            <div className="panel game-card runner">
              <span className="game-art runner" aria-hidden="true">
                <Gem size={40} />
              </span>
              <h2>Word Gem Runner</h2>
              <p>
                Run along the floating stones. Read the meaning, then steer into the gem with the
                matching word.
              </p>
              <Link className="primary-button" to="/games" search={{ game: "runner" }}>
                Play Word Gem Runner <ArrowRight size={17} />
              </Link>
            </div>
            <div className="panel game-card glide">
              <span className="game-art glide" aria-hidden="true">
                <Bird size={40} />
              </span>
              <h2>Skyward Glide</h2>
              <p>
                A tired bird is flying home. Every right word lifts its wings. Keep it above the
                clouds until it reaches its nest.
              </p>
              <Link className="primary-button" to="/games" search={{ game: "glide" }}>
                Play Skyward Glide <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <p className="game-disclaimer">
            Just for fun and a little word practice, not a promise of better intelligence, grades or
            brain performance. Game XP is capped at 10 a day.
          </p>
        </>
      )}
    </Shell>
  );
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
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
function useGameSave(game: GameId) {
  const save = useServerFn(saveGame);
  const query = useQueryClient();
  const [id, setId] = useState("");
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  return {
    mutation,
    begin() {
      mutation.reset();
      const next = crypto.randomUUID();
      setId(next);
      return next;
    },
    send: (score: number, key = id) => mutation.mutate({ data: { game, score, id: key } }),
  };
}
function Intro({
  icon,
  title,
  children,
  onStart,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  onStart: () => void;
}) {
  return (
    <div className="panel game-intro">
      <span className="game-art">{icon}</span>
      <h2>{title}</h2>
      {children}
      <p className="game-small">60 seconds · Pause anytime · +5 XP per game per day</p>
      <button className="primary-button" onClick={onStart}>
        Start game <Play size={15} />
      </button>
    </div>
  );
}
function Ending({
  title,
  note,
  score,
  save,
  onAgain,
}: {
  title: string;
  note: string;
  score: number;
  save: ReturnType<typeof useGameSave>;
  onAgain: () => void;
}) {
  return (
    <div className="game-ending" role="status">
      <h2>{title}</h2>
      <p>{note}</p>
      <div className="stat-big">{score}</div>
      <p>Your score</p>
      {save.mutation.isPending ? (
        <p>Saving your score…</p>
      ) : save.mutation.data ? (
        <p className="success-notice">Score saved · +{save.mutation.data.xp} XP</p>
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
/** In development, `window.__wq.sim(seconds)` fast-forwards the running game for checks. */
function useDebugHook(step: (dt: number) => void, state: () => unknown) {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const hook = {
      sim(seconds: number) {
        for (let i = 0; i < seconds * 60; i++) step(1 / 60);
        return state();
      },
      get state() {
        return state();
      },
    };
    (window as unknown as { __wq?: typeof hook }).__wq = hook;
    return () => {
      delete (window as unknown as { __wq?: typeof hook }).__wq;
    };
  }, [step, state]);
}
function RunnerGame({ words }: { words: QuizWord[] }) {
  const [phase, setPhase] = useState<"intro" | "playing" | "ended">("intro");
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const [hud, setHud] = useState({
    seconds: 60,
    score: 0,
    streak: 0,
    prompt: "",
    options: [] as string[],
    miss: "",
  });
  const sim = useRef<RunnerState | null>(null);
  const rng = useRef<Rng>(() => 0);
  const pausedRef = useRef(false);
  const key = useRef("");
  const shown = useRef("");
  const miss = useRef("");
  const save = useGameSave("runner");
  const send = save.send;
  const step = useCallback(
    (dt: number) => {
      const s = sim.current;
      if (!s || s.over || pausedRef.current) return;
      const before = currentGate(s);
      for (const event of stepRunner(s, dt, words, rng.current)) {
        if (event === "gem") {
          feedback("gem");
          miss.current = "";
          setBurst((b) => b + 1);
        } else if (event === "miss") {
          feedback("wrong");
          miss.current = before?.options[before.answer] ?? "";
        } else {
          feedback("complete");
          setPhase("ended");
          send(s.score, key.current);
        }
      }
      const gate = currentGate(s);
      const prompt = gate?.prompt ?? "";
      const line = `${Math.ceil(s.left)}|${s.score}|${s.streak}|${prompt}|${miss.current}`;
      if (line === shown.current) return;
      shown.current = line;
      setHud({
        seconds: Math.ceil(s.left),
        score: s.score,
        streak: s.streak,
        prompt,
        options: gate?.options ?? [],
        miss: miss.current,
      });
    },
    [words, send],
  );
  const snapshot = useCallback(() => sim.current && { ...sim.current }, []);
  useDebugHook(step, snapshot);
  function start() {
    rng.current = mulberry32(Date.now());
    sim.current = createRunner(words, rng.current);
    key.current = save.begin();
    miss.current = "";
    pausedRef.current = false;
    setPaused(false);
    setPhase("playing");
    feedback("tap");
  }
  const move = useCallback((dir: -1 | 1) => {
    const s = sim.current;
    if (!s || s.over || pausedRef.current) return;
    steer(s, dir);
    feedback("tap");
  }, []);
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const dir =
        e.code === "ArrowLeft" || e.code === "KeyA"
          ? -1
          : e.code === "ArrowRight" || e.code === "KeyD"
            ? 1
            : 0;
      if (!dir) return;
      e.preventDefault();
      move(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, move]);
  if (phase === "intro")
    return (
      <Intro icon={<Gem size={40} />} title="Word Gem Runner" onStart={start}>
        <p>
          A meaning appears at the top. Three gems float ahead, each under a word. Steer into the
          gem whose word matches before you reach it.
        </p>
        <p className="game-small">
          Move with the arrow keys, A and D, the two buttons, or by tapping the left or right side.
        </p>
      </Intro>
    );
  return (
    <div className="game-play">
      <div className="game-clock">
        <span>
          {hud.seconds}s left · Score {hud.score}
          {hud.streak > 1 ? ` · ${hud.streak} in a row` : ""}
        </span>
        {phase === "playing" && (
          <button
            className="secondary-button"
            onClick={() => {
              pausedRef.current = !paused;
              setPaused(!paused);
            }}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Resume" : "Pause"}
          </button>
        )}
      </div>
      <div className="game-prompt" aria-live="polite">
        <span className="tiny-tag">FIND THE WORD THAT MEANS</span>
        <p>{hud.prompt}</p>
        {phase === "playing" && (
          <div className="lane-words" aria-label="Words on the left, middle and right gems">
            {hud.options.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </div>
        )}
        {hud.miss && <small>The last one was “{hud.miss}”.</small>}
      </div>
      <div
        className="game-stage"
        data-scene-ready={ready ? "1" : undefined}
        onPointerDown={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          move(e.clientX - box.left < box.width / 2 ? -1 : 1);
        }}
      >
        <SceneBoundary>
          <Suspense fallback={<p className="climb-loading">Laying the stones…</p>}>
            <RunnerScene sim={sim} step={step} onReady={() => setReady(true)} />
          </Suspense>
        </SceneBoundary>
        <Celebration burst={burst} />
        {paused && <div className="game-veil">Paused. Resume whenever you’re ready.</div>}
        {phase === "ended" && (
          <div className="game-veil">
            <Ending
              title="A good run."
              note={
                hud.score
                  ? "Every gem was a word you knew."
                  : "The gems will be waiting. Try again when you’re ready."
              }
              score={hud.score}
              save={save}
              onAgain={start}
            />
          </div>
        )}
      </div>
      {phase === "playing" && (
        <div className="game-pad">
          <button aria-label="Move left" onClick={() => move(-1)}>
            <ChevronLeft size={28} />
          </button>
          <button aria-label="Move right" onClick={() => move(1)}>
            <ChevronRight size={28} />
          </button>
        </div>
      )}
    </div>
  );
}
function GlideGame({ words }: { words: QuizWord[] }) {
  const [phase, setPhase] = useState<"intro" | "playing" | "ended">("intro");
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const [hud, setHud] = useState({
    score: 0,
    lift: 62,
    journey: 0,
    prompt: "",
    options: [] as string[],
    home: false,
    last: "" as "" | "lift" | "dip",
  });
  const sim = useRef<GlideState | null>(null);
  const rng = useRef<Rng>(() => 0);
  const pausedRef = useRef(false);
  const key = useRef("");
  const shown = useRef("");
  const last = useRef<"" | "lift" | "dip">("");
  const save = useGameSave("glide");
  const send = save.send;
  const sync = useCallback(() => {
    const s = sim.current;
    if (!s) return;
    const lift = Math.round(s.altitude * 100);
    const journey = Math.round(s.distance * 100);
    const line = `${s.score}|${lift}|${journey}|${s.question.prompt}|${s.outcome}|${last.current}`;
    if (line === shown.current) return;
    shown.current = line;
    setHud({
      score: s.score,
      lift,
      journey,
      prompt: s.question.prompt,
      options: s.question.options,
      home: s.outcome === "home",
      last: last.current,
    });
  }, []);
  const step = useCallback(
    (dt: number) => {
      const s = sim.current;
      if (!s || s.outcome !== "flying" || pausedRef.current) return;
      for (const event of stepGlide(s, dt)) {
        feedback(event === "home" ? "complete" : "land");
        setPhase("ended");
        send(s.score, key.current);
      }
      sync();
    },
    [send, sync],
  );
  const snapshot = useCallback(() => sim.current && { ...sim.current }, []);
  useDebugHook(step, snapshot);
  function start() {
    rng.current = mulberry32(Date.now());
    sim.current = createGlide(words, rng.current);
    key.current = save.begin();
    last.current = "";
    pausedRef.current = false;
    setPaused(false);
    setPhase("playing");
    feedback("tap");
    sync();
  }
  const answer = useCallback(
    (choice: number) => {
      const s = sim.current;
      if (!s || pausedRef.current) return;
      const result = answerGlide(s, choice, words, rng.current);
      if (!result) return;
      last.current = result;
      feedback(result === "lift" ? "lift" : "wrong");
      if (result === "lift") setBurst((b) => b + 1);
      sync();
    },
    [words, sync],
  );
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const choice = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
      if (choice >= 0) answer(choice);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, answer]);
  if (phase === "intro")
    return (
      <Intro icon={<Bird size={40} />} title="Skyward Glide" onStart={start}>
        <p>
          The bird is slowly sinking toward the clouds. Choose the word that matches each meaning to
          give its wings a lift, and keep it flying until it reaches its nest.
        </p>
        <p className="game-small">Tap a word, or press 1, 2 or 3.</p>
      </Intro>
    );
  return (
    <div className="game-play">
      <div className="game-clock">
        <span>Score {hud.score}</span>
        {phase === "playing" && (
          <button
            className="secondary-button"
            onClick={() => {
              pausedRef.current = !paused;
              setPaused(!paused);
            }}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Resume" : "Pause"}
          </button>
        )}
      </div>
      <div className="game-meters">
        <label>
          Height
          <span className="game-meter lift">
            <span style={{ width: `${hud.lift}%` }} />
          </span>
        </label>
        <label>
          Way home
          <span className="game-meter">
            <span style={{ width: `${hud.journey}%` }} />
          </span>
        </label>
      </div>
      <div className="game-stage" data-scene-ready={ready ? "1" : undefined}>
        <SceneBoundary>
          <Suspense fallback={<p className="climb-loading">Gathering the clouds…</p>}>
            <GlideScene sim={sim} step={step} onReady={() => setReady(true)} />
          </Suspense>
        </SceneBoundary>
        <Celebration burst={burst} />
        {paused && <div className="game-veil">Paused. Resume whenever you’re ready.</div>}
        {phase === "ended" && (
          <div className="game-veil">
            <Ending
              title={hud.home ? "Home, safe and sound." : "Resting on a cloud."}
              note={
                hud.home
                  ? "Your words carried the bird all the way to its nest."
                  : "The bird is safe and catching its breath. Try again to bring it home."
              }
              score={hud.score}
              save={save}
              onAgain={start}
            />
          </div>
        )}
      </div>
      {phase === "playing" && !paused && (
        <div className="game-answer">
          <div className="game-prompt" aria-live="polite">
            <span className="tiny-tag">WHICH WORD MEANS</span>
            <p>{hud.prompt}</p>
          </div>
          <div className={`game-options ${hud.last}`} key={hud.prompt}>
            {hud.options.map((word, i) => (
              <button key={word} onClick={() => answer(i)}>
                <span>{i + 1}</span>
                {word}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
