import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Balloon,
  Bird,
  Blocks,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Fish,
  Gem,
  Lamp,
  Layers,
  Lock,
  NotebookPen,
  PackageCheck,
  Pause,
  ScrollText,
  Shuffle,
  Sparkles,
  Sprout,
  TramFront,
  Play,
} from "lucide-react";
import { accountOptions, contentOptions, statsOf, type Word } from "@/lib/quest-queries";
import { feedback } from "@/lib/feedback";
import { mulberry32, practised, type Rng } from "@/game/sim/questions";
import { createRunner, currentGate, steer, stepRunner, type RunnerState } from "@/game/sim/runner";
import { answerGlide, createGlide, stepGlide, type GlideState } from "@/game/sim/glide";
import { gamesForTrack, type GameId } from "@/game/registry";
import { Shell, SectionTitle } from "@/components/quest/shell";
import { Celebration } from "@/components/quest/celebrate";
import {
  Ending,
  Intro,
  SceneBoundary,
  useDebugHook,
  useGameSave,
} from "@/components/quest/game-frame";
import RainGame from "@/components/quest/games/rain";
import TramGame from "@/components/quest/games/tram";
import LanternGame from "@/components/quest/games/lantern";
import MatchGame from "@/components/quest/games/match";
import WeaveGame from "@/components/quest/games/weave";
import MendGame from "@/components/quest/games/mend";
import { foundWords, trackOf } from "@/lib/quest-path";
import { MATCH } from "@/game/sim/match";
import { pageHead } from "@/lib/head";
import { BeaconGame, BridgeGame, CargoGame, RhymeGame } from "@/components/quest/games/english-games";
import { SOUND_SETS, soundOpen } from "@/lib/phonics";
import type { SoundWord } from "@/game/sim/rhyme";
import {
  GrabGame,
  RootsGame,
  ScaleGame,
  TideGame,
  TwinsGame,
} from "@/components/quest/games/word-arcade";
import { GRAB, grabWords } from "@/game/sim/grab";
import { TWINS, twinWords } from "@/game/sim/twins";
const RunnerScene = lazy(() => import("@/game/scene/runner-scene"));
const GlideScene = lazy(() => import("@/game/scene/glide-scene"));
const ART = {
  runner: Gem,
  glide: Bird,
  match: Layers,
  rain: CloudRain,
  tram: TramFront,
  lantern: Lamp,
  weave: Sparkles,
  mend: ScrollText,
  beacon: Lamp,
  bridge: Blocks,
  cargo: PackageCheck,
  rhyme: Balloon,
  tide: Fish,
  grab: Shuffle,
  scale: ArrowDownUp,
  roots: Sprout,
  twins: NotebookPen,
};
const WORD_MISSIONS: readonly GameId[] = ["beacon", "bridge", "cargo", "grab", "twins"];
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
  // Word games only use words the learner has already uncovered on the staircase.
  const words = foundWords(content.words, account.steps, trackOf(account.profile.track));
  const primary = trackOf(account.profile.track) === "primary";
  const wordsReady = words.length >= MATCH.MIN_WORDS;
  const availableGames = gamesForTrack(primary ? "primary" : "secondary");
  const chosen = availableGames.find((g) => g.id === game);
  // Some games need more than a handful of uncovered words: enough of the right kind.
  const short: Partial<Record<GameId, boolean>> = {
    grab: grabWords(words, primary).length < GRAB.MIN_WORDS,
    twins: twinWords(words).length < TWINS.MIN_WORDS,
  };
  const selected: GameId | null =
    chosen && !short[chosen.id] && (WORD_MISSIONS.includes(chosen.id) ? wordsReady : chosen.kind === "mission" || wordsReady) ? chosen.id : null;
  const taughtSounds = account.finished.filter((k) => k.startsWith("phonics:")).map((k) => k.slice(8));
  const rhymeBank: SoundWord[] = SOUND_SETS.filter((_, i) => soundOpen(i, taughtSounds)).flatMap((set) =>
    set.words.map(([word, sounds, near, picture]) => ({ word, sounds, near: near.map((x) => x[0]!).filter(Boolean), ...(picture ? { picture } : {}) })),
  );
  return (
    <Shell active="Games" signedIn xp={stats.xp} streak={stats.streak}>
      {selected ? (
        <div className="game-board">
          <Link to="/games" className="text-button game-back">
            <ArrowLeft size={14} />
            All games
          </Link>
          {selected === "runner" ? (
            <RunnerGame words={words} gentle={primary} />
          ) : selected === "glide" ? (
            <GlideGame words={words} gentle={primary} />
          ) : selected === "match" ? (
            <MatchGame words={words} gentle={primary} />
          ) : selected === "rain" ? (
            <RainGame />
          ) : selected === "tram" ? (
            <TramGame />
          ) : selected === "lantern" ? (
            <LanternGame />
          ) : selected === "weave" ? (
            <WeaveGame />
          ) : selected === "beacon" ? (
            <BeaconGame words={words} />
          ) : selected === "bridge" ? (
            <BridgeGame words={words} />
          ) : selected === "cargo" ? (
            <CargoGame words={words} />
          ) : selected === "rhyme" ? (
            <RhymeGame bank={rhymeBank} />
          ) : selected === "tide" ? (
            <TideGame gentle={primary} />
          ) : selected === "grab" ? (
            <GrabGame words={words} gentle={primary} />
          ) : selected === "scale" ? (
            <ScaleGame />
          ) : selected === "roots" ? (
            <RootsGame />
          ) : selected === "twins" ? (
            <TwinsGame words={words} />
          ) : (
            <MendGame start={account.progress.find((p) => p.game === "mend")?.stage ?? 1} />
          )}
        </div>
      ) : (
        <>
          <SectionTitle
            eyebrow="A PLAYFUL LITTLE PAUSE"
            title="Pick a mission."
            description="Short English challenges for your words and reading. Each one has a job to finish."
          />
          <div className="game-selection">
            {availableGames.map((g) => {
              const Icon = ART[g.id];
              const saved = account.progress.find((p) => p.game === g.id);
              return (
                <div className={`panel game-card ${g.id}`} key={g.id}>
                  <span className={`game-art ${g.id}`} aria-hidden="true">
                    <Icon size={40} />
                  </span>
                  <h2>{g.title}</h2>
                  <p>{g.mission}</p>
                  <p className="game-tags">
                    {g.skills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </p>
                  <p className="game-best">
                    {saved
                      ? `Best score ${saved.best_score}` +
                        (g.kind === "mission"
                          ? ` · ${saved.missions_completed} ${saved.missions_completed === 1 ? "mission" : "missions"} complete · Stage ${saved.stage} of 5`
                          : "")
                      : "Not played yet"}
                  </p>
                  {((g.kind === "word" || WORD_MISSIONS.includes(g.id)) && !wordsReady) ||
                  short[g.id] ? (
                    <Link className="secondary-button" to="/learn">
                      <Lock size={15} />{" "}
                      {wordsReady
                        ? "Uncover more words on the staircase to play"
                        : `Uncover ${MATCH.MIN_WORDS} words on the staircase to play`}
                    </Link>
                  ) : (
                    <Link className="primary-button" to="/games" search={{ game: g.id }}>
                      Play {g.title} <ArrowRight size={17} />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
          <p className="game-disclaimer">
            Just for fun and a little practice, not a promise of better intelligence, grades or
            brain performance. Game XP is capped at 10 a day.
          </p>
        </>
      )}
    </Shell>
  );
}
function RunnerGame({ words, gentle }: { words: Word[]; gentle: boolean }) {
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
          send(s.score, key.current, { won: false, stage: 1, words: practised(s.log, words) });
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
    sim.current = createRunner(words, rng.current, gentle);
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
      <Intro icon={<Gem size={40} />} title="Word Gem Runner" onStart={start} game="runner">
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
              game="runner"
              won={hud.score > 0}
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
function GlideGame({ words, gentle }: { words: Word[]; gentle: boolean }) {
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
        send(s.score, key.current, { won: false, stage: 1, words: practised(s.log, words) });
      }
      sync();
    },
    [send, sync, words],
  );
  const snapshot = useCallback(() => sim.current && { ...sim.current }, []);
  useDebugHook(step, snapshot);
  function start() {
    rng.current = mulberry32(Date.now());
    sim.current = createGlide(words, rng.current, gentle);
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
      <Intro icon={<Bird size={40} />} title="Skyward Glide" onStart={start} game="glide">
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
              game="glide"
              won={hud.home}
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
