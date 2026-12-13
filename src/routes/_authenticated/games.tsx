import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Grid2X2, Hash, ArrowRight, ArrowLeft, Pause, Play, CheckCircle2 } from "lucide-react";
import { accountOptions, statsOf } from "@/lib/quest-queries";
import { saveGame } from "@/lib/quest.functions";
import { memoryScore } from "@/lib/quest-rules";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/_authenticated/games")({
  validateSearch: z.object({ game: z.string().optional() }),
  head: () => pageHead("A fresh little challenge"),
  component: Games,
});
function Games() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const { game } = Route.useSearch();
  const selected = game === "memory" || game === "number" ? game : null;
  return (
    <Shell active="Games" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle
        eyebrow="A PLAYFUL LITTLE PAUSE"
        title="Change up your rhythm."
        description="Two original mini-games. One minute. Just for the fun of it."
      />
      {selected ? (
        <Game key={selected} game={selected} />
      ) : (
        <>
          <div className="game-selection">
            <div className="panel bg-lavender">
              <Grid2X2 size={45} />
              <h2>Memory Grid</h2>
              <p>Spot the glowing tiles. Remember where they were. How many can you recall?</p>
              <Link className="primary-button" to="/games" search={{ game: "memory" }}>
                Play Memory Grid <ArrowRight size={17} />
              </Link>
            </div>
            <div className="panel bg-peach">
              <Hash size={45} />
              <h2>Number Span</h2>
              <p>A short sequence. A little focus. Repeat the numbers in the same order.</p>
              <Link className="primary-button" to="/games" search={{ game: "number" }}>
                Play Number Span <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <p className="game-disclaimer">
            Fun mental exercise, not a promise of better intelligence, grades or brain performance.
            Game XP is capped at 10 a day.
          </p>
        </>
      )}
    </Shell>
  );
}
function Game({ game }: { game: "memory" | "number" }) {
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(60);
  const [phase, setPhase] = useState<"show" | "recall" | "result">("show");
  const [round, setRound] = useState(1);
  const [pattern, setPattern] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [digits, setDigits] = useState("");
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [notice, setNotice] = useState("");
  const [id, setId] = useState("");
  const [ended, setEnded] = useState(false);
  const save = useServerFn(saveGame);
  const query = useQueryClient();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  function makeRound(n: number) {
    setRound(n);
    setPicked([]);
    setInput("");
    setNotice("");
    setPhase("show");
    if (game === "memory") {
      const cells = Array.from({ length: 16 }, (_, i) => i);
      for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const v = cells[i];
        const w = cells[j];
        if (v !== undefined && w !== undefined) {
          cells[i] = w;
          cells[j] = v;
        }
      }
      setPattern(cells.slice(0, Math.min(3 + Math.floor(n / 2), 8)));
    } else
      setDigits(
        Array.from({ length: Math.min(n + 2, 9) }, () => Math.floor(Math.random() * 10)).join(""),
      );
  }
  function start() {
    setId(crypto.randomUUID());
    setRunning(true);
    setEnded(false);
    setPaused(false);
    setSeconds(60);
    setScore(0);
    mutation.reset();
    makeRound(1);
  }
  useEffect(() => {
    if (!running || paused || ended) return;
    const timer = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [running, paused, ended]);
  useEffect(() => {
    if (!running || paused || phase !== "show" || ended) return;
    const timer = setTimeout(() => setPhase("recall"), game === "memory" ? 1800 : 2400);
    return () => clearTimeout(timer);
  }, [running, paused, phase, round, game, ended]);
  useEffect(() => {
    if (!running || seconds > 0 || ended) return;
    setEnded(true);
    setRunning(false);
    mutation.mutate({ data: { game, score, id } });
  }, [seconds, running, ended, score, id, game]);
  function check() {
    const correct =
      game === "memory"
        ? picked.length === pattern.length && picked.every((c) => pattern.includes(c))
        : input === digits;
    setScore((old) =>
      Math.min(
        1000,
        old + (correct ? memoryScore(game === "memory" ? pattern.length : digits.length) : 0),
      ),
    );
    setNotice(
      correct
        ? "Nicely remembered! Ready for one more?"
        : game === "number"
          ? `The sequence was ${digits}. Let’s try another.`
          : "Not quite. The highlighted tiles show the pattern. Let’s try another.",
    );
    setPhase("result");
  }
  return (
    <div className="game-board">
      <Link
        to="/games"
        className="text-button"
        style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 20 }}
      >
        <ArrowLeft size={14} />
        All games
      </Link>
      <div className="panel">
        {!running && !ended ? (
          <>
            <span className="activity-icon teal" style={{ margin: "0 auto 20px" }}>
              {game === "memory" ? <Grid2X2 /> : <Hash />}
            </span>
            <h2>{game === "memory" ? "Memory Grid" : "Number Span"}</h2>
            <p style={{ marginTop: 15 }}>
              {game === "memory"
                ? "A pattern will glow for a moment. When it disappears, select the same tiles and check your answer."
                : "Remember the digits as they appear. When they disappear, enter them in the same order—including any zero at the start."}
            </p>
            <p style={{ marginTop: 12, fontSize: 12 }}>
              60 seconds · Pause anytime · +5 XP per game per day
            </p>
            <button className="primary-button" onClick={start}>
              Start game <Play size={15} />
            </button>
          </>
        ) : ended ? (
          <>
            <CheckCircle2 size={38} className="text-primary" style={{ margin: "0 auto 18px" }} />
            <h2>A good little challenge.</h2>
            <div className="stat-big">{score}</div>
            <p>Your score</p>
            {mutation.isPending ? (
              <p role="status">Saving your score…</p>
            ) : mutation.data ? (
              <p className="success-notice">Score saved · +{mutation.data.xp} XP</p>
            ) : (
              <>
                <ErrorNotice error={mutation.error} />
                <button
                  className="secondary-button"
                  onClick={() => mutation.mutate({ data: { game, score, id } })}
                >
                  Retry saving score
                </button>
              </>
            )}
            <button className="primary-button" onClick={start}>
              Play again <ArrowRight size={15} />
            </button>
          </>
        ) : (
          <>
            <div className="game-clock">
              <span>
                {seconds}s left · Score {score}
              </span>
              <button className="secondary-button" onClick={() => setPaused(!paused)}>
                {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Resume" : "Pause"}
              </button>
            </div>
            <p className="eyebrow">ROUND {round}</p>
            <h2>
              {paused
                ? "Take your time."
                : phase === "show"
                  ? "Take a good look."
                  : phase === "recall"
                    ? "What do you remember?"
                    : "One more little step."}
            </h2>
            {paused ? (
              <p style={{ padding: "60px 0" }}>
                Your game is paused. Resume whenever you’re ready.
              </p>
            ) : game === "memory" ? (
              <div className="memory-grid">
                {Array.from({ length: 16 }, (_, i) => (
                  <button
                    key={i}
                    aria-label={`Tile ${i + 1}`}
                    aria-pressed={picked.includes(i)}
                    disabled={phase !== "recall"}
                    className={
                      (
                        phase === "show" || phase === "result"
                          ? pattern.includes(i)
                          : picked.includes(i)
                      )
                        ? "lit"
                        : ""
                    }
                    onClick={() =>
                      setPicked((old) =>
                        old.includes(i) ? old.filter((x) => x !== i) : [...old, i],
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="number-display" aria-label="Number sequence">
                  {phase === "show" ? digits : phase === "result" ? digits : "· · ·"}
                </div>
                {phase === "recall" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      check();
                    }}
                  >
                    <div className="field">
                      <label htmlFor="number-recall">Enter the number sequence</label>
                      <input
                        id="number-recall"
                        inputMode="numeric"
                        autoComplete="off"
                        value={input}
                        maxLength={9}
                        onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
                      />
                    </div>
                    <button className="primary-button" disabled={!input}>
                      Check sequence
                    </button>
                  </form>
                )}
              </>
            )}
            {!paused && phase === "recall" && game === "memory" && (
              <button className="primary-button" disabled={!picked.length} onClick={check}>
                Check tiles
              </button>
            )}
            {!paused && phase === "result" && (
              <>
                <p className="answer-feedback" role="status">
                  {notice}
                </p>
                <button className="primary-button" onClick={() => makeRound(round + 1)}>
                  Next round <ArrowRight size={15} />
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
