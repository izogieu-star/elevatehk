// The five quick word games played on a flat board rather than in a 3D scene: Word Tide,
// Letter Grab, Word Scale, Root Finder and Twin Words. Each keeps its rules in src/game/sim.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Check,
  Delete,
  Fish,
  Info,
  Lightbulb,
  NotebookPen,
  Shuffle,
  Sprout,
  X,
} from "lucide-react";
import type { Word } from "@/lib/quest-queries";
import { feedback } from "@/lib/feedback";
import { Intro, MissionLayout, useDebugHook, useKeys, useMission } from "../game-frame";
import { InfoTip } from "../info-tip";
import {
  SIZES,
  TIDE,
  createTide,
  erase,
  sizeOf,
  stepTide,
  submitTide,
  tideGoal,
  typeLetter,
  type TideStem,
} from "@/game/sim/tide";
import {
  GRAB,
  createGrab,
  grabGoal,
  hintGrab,
  placeTile,
  stepGrab,
  takeBack,
  typeTile,
} from "@/game/sim/grab";
import { SCALE, createScale, moveCard, nextScale, stepScale, submitScale } from "@/game/sim/scale";
import { ROOTS, chooseRoot, createRoots, speedLeft, stepRoots } from "@/game/sim/roots";
import { TWINS, circle, createTwins, stepTwins } from "@/game/sim/twins";

/** These games are pages, not 3D scenes, so each keeps its own clock ticking. */
function useTicker(m: { phase: string; step: (dt: number) => void; markReady: () => void }) {
  const { phase, step, markReady } = m;
  useEffect(() => {
    markReady();
    if (phase !== "playing") return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      step(Math.min(0.1, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, step, markReady]);
}
/** The small counter in the corner of each board. */
function Chip({ label, score }: { label: string; score: number }) {
  return (
    <p className="arcade-chip">
      <span>{label}</span>
      <span>
        SCORE <b>{score}</b>
      </span>
    </p>
  );
}
const vars = (v: Record<string, string | number>) => v as CSSProperties;
/** Keeps a tap on an on-screen key from taking the keyboard's focus. */
const noFocus = { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() };
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

/** Word Tide: type as many words as you can that begin with the letters on show. */
export function TideGame({ gentle }: { gentle: boolean }) {
  const [bank, setBank] = useState<TideStem[] | null>(null);
  useEffect(() => {
    let on = true;
    // The word book is large, so it is fetched only when this game is opened.
    void import("@/game/sim/tide-bank").then((b) => {
      if (on) setBank(b.tideBank());
    });
    return () => {
      on = false;
    };
  }, []);
  const goal = tideGoal(gentle);
  const m = useMission("tide", {
    create: (rng) => createTide(bank ?? [], rng, gentle),
    advance: stepTide,
    result: (s) => ({
      over: s.outcome === "ended",
      won: s.words >= goal,
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? TIDE.ROUND_TIME),
      round: s?.round ?? 1,
      stem: s?.stem.stem ?? "",
      typed: s?.typed ?? "",
      rings: s?.rings ?? SIZES.map(() => 0),
      words: s?.words ?? 0,
      score: s?.score ?? 0,
      last: s?.last ?? null,
      note: s?.note ? { kind: s.note.kind, text: s.note.text } : null,
      rest: (s?.rest ?? 0) > 0,
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "ring") {
        feedback("step");
        celebrate();
      } else if (event === "round") feedback("land");
    },
  });
  useTicker(m);
  const { act, sim, phase, hud } = m;
  const press = useCallback(
    (letter: string) => {
      if (act((s) => typeLetter(s, letter))) feedback("tap");
    },
    [act],
  );
  const back = useCallback((all = false) => void act((s) => erase(s, all)), [act]);
  const enter = useCallback(() => {
    const verdict = act(submitTide);
    if (verdict) feedback(verdict === "word" ? "correct" : verdict === "short" ? "tap" : "wrong");
  }, [act]);
  const solve = useCallback(() => {
    const s = sim.current;
    if (!s) return;
    const word = [...s.stem.words].find(
      (w) => !s.found.includes(w) && (s.rings[sizeOf(w.length)] ?? 0) < TIDE.PER_SIZE,
    );
    if (!word) return;
    back(true);
    for (const letter of word.slice(s.stem.stem.length)) press(letter);
    enter();
  }, [sim, back, press, enter]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(phase === "playing", (code) => {
    if (/^Key[A-Z]$/.test(code)) press(code.slice(3));
    else if (code === "Backspace") back();
    else if (code === "Enter") enter();
    else return false;
    return true;
  });
  if (!bank) return <p className="climb-loading">Filling the tank…</p>;
  if (phase === "intro")
    return (
      <Intro
        icon={<Fish size={40} />}
        title="Word Tide"
        onStart={m.start}
        seconds={TIDE.ROUNDS * TIDE.ROUND_TIME}
        game="tide"
      >
        <p>
          <b>Mission:</b> catch {goal} words in {TIDE.ROUNDS} rounds.{" "}
          <InfoTip label="How to play Word Tide">
            <b>How to play</b>
            <span>
              Each round gives you the first letters of a word. Type as many words as you can that
              start with them and press Enter. Longer words score more. Every word length has a
              ring that holds {TIDE.PER_SIZE} words, and a full ring gives a bonus.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  return (
    <div className="mission-arcade mission-tide">
      <MissionLayout
        m={m}
        game="tide"
        status={`Round ${hud.round} of ${TIDE.ROUNDS} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left this round", value: (hud.seconds / TIDE.ROUND_TIME) * 100 },
          {
            label: `Words caught ${hud.words}${hud.words < goal ? ` of ${goal}` : ""}`,
            value: (hud.words / goal) * 100,
            tone: "lift",
          },
        ]}
        scene={
          <div className="tide-tank">
            <Chip label={`ROUND ${hud.round} of ${TIDE.ROUNDS}`} score={hud.score} />
            <div className="tide-window">
              <span
                className="tide-dial"
                style={vars({ "--left": hud.seconds / TIDE.ROUND_TIME })}
                aria-hidden="true"
              />
              <Fish className="tide-fish one" aria-hidden="true" />
              <Fish className="tide-fish two" aria-hidden="true" />
              <Fish className="tide-fish three" aria-hidden="true" />
              {hud.last && (
                <span className="tide-bubble" key={hud.last.n}>
                  {hud.last.word}
                  <b>+{hud.last.points}</b>
                </span>
              )}
              <p className="tide-note" aria-live="polite">
                {hud.rest
                  ? `Round ${hud.round} is over. New letters are coming…`
                  : hud.note && hud.note.kind !== "word"
                    ? hud.note.text
                    : ""}
              </p>
            </div>
            <ol className="tide-rings" aria-label="Words found of each length">
              {SIZES.map((label, i) => {
                const n = hud.rings[i] ?? 0;
                return (
                  <li
                    key={label}
                    className={n >= TIDE.PER_SIZE ? "full" : ""}
                    style={vars({ "--fill": n / TIDE.PER_SIZE })}
                    aria-label={`${label} letters: ${n} of ${TIDE.PER_SIZE}`}
                  >
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        }
        loading="Filling the tank…"
        ending={
          m.final?.won
            ? { title: "A fine catch.", note: `${hud.words} words caught on the tide.` }
            : { title: "The tide is out.", note: `${hud.words} of ${goal} words caught.` }
        }
      >
        <div className="tide-keys">
          <div className="tide-typed">
            <p aria-label="Your word">
              <b>{hud.stem}</b>
              {hud.typed}
              <i aria-hidden="true" />
            </p>
            {hud.typed && (
              <button aria-label="Clear your letters" onClick={() => back(true)} {...noFocus}>
                <X size={16} />
              </button>
            )}
          </div>
          {ROWS.map((row, at) => (
            <div className="tide-row" key={row}>
              {[...row].map((letter) => (
                <button key={letter} onClick={() => press(letter)} {...noFocus}>
                  {letter.toUpperCase()}
                </button>
              ))}
              {at === 2 && (
                <button className="wide" aria-label="Delete a letter" onClick={() => back()} {...noFocus}>
                  <Delete size={20} />
                </button>
              )}
            </div>
          ))}
          <button className="tide-enter" onClick={enter} {...noFocus}>
            ENTER
          </button>
        </div>
      </MissionLayout>
    </div>
  );
}

/** Letter Grab: put scrambled letter tiles in order to spell the word that fits the meaning. */
export function GrabGame({ words, gentle }: { words: Word[]; gentle: boolean }) {
  const goal = grabGoal(gentle);
  const m = useMission("grab", {
    create: (rng) => createGrab(words, rng, gentle),
    advance: stepGrab,
    result: (s) => ({
      over: s.outcome === "ended",
      won: s.solved >= goal,
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? GRAB.DURATION),
      score: s?.score ?? 0,
      level: s?.difficulty.level ?? 1,
      solved: s?.solved ?? 0,
      turn: s?.turn ?? 0,
      meaning: s?.word.meaning ?? "",
      tiles: s?.tiles ?? [],
      placed: s?.placed ?? [],
      locked: s?.locked ?? 0,
      note: s?.note ? { kind: s.note.kind, text: s.note.text } : null,
      done: (s?.wait ?? 0) > 0,
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "grabbed") celebrate();
    },
  });
  useTicker(m);
  const { act, sim, phase, hud } = m;
  const sound = (verdict: string | null) => {
    if (verdict) feedback(verdict === "right" ? "correct" : verdict === "wrong" ? "wrong" : "tap");
  };
  const place = (i: number) => sound(act((s) => placeTile(s, i)));
  const hint = () => sound(act(hintGrab));
  const undo = () => void act(takeBack);
  const solve = useCallback(() => {
    act((s) => {
      while (s.placed.length > s.locked) s.placed.pop();
      for (const letter of s.word.word.slice(s.locked)) typeTile(s, letter);
    });
  }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(phase === "playing", (code) => {
    if (/^Key[A-Z]$/.test(code)) sound(act((s) => typeTile(s, code.slice(3))));
    else if (code === "Backspace") undo();
    else if (code === "ShiftLeft" || code === "ShiftRight") hint();
    else return false;
    return true;
  });
  if (phase === "intro")
    return (
      <Intro
        icon={<Shuffle size={40} />}
        title="Letter Grab"
        onStart={m.start}
        seconds={GRAB.DURATION}
        game="grab"
      >
        <p>
          <b>Mission:</b> spell {goal} words from their jumbled letters.{" "}
          <InfoTip label="How to play Letter Grab">
            <b>How to play</b>
            <span>
              Read the meaning, then tap the tiles in order, or type, to spell the word. Quick
              answers score more. “Letter” sets the next letter for you and costs {GRAB.HINT_COST}{" "}
              points.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  return (
    <div className="mission-arcade mission-grab">
      <MissionLayout
        m={m}
        game="grab"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / GRAB.DURATION) * 100 },
          {
            label: `Words spelt ${hud.solved}${hud.solved < goal ? ` of ${goal}` : ""}`,
            value: (hud.solved / goal) * 100,
            tone: "lift",
          },
        ]}
        scene={
          <div className="grab-board">
            <Chip label={`WORD ${hud.turn + 1}`} score={hud.score} />
            <div className="grab-panel">
              <div
                className={`grab-boxes ${hud.done ? "done" : ""}`}
                aria-label={`Your letters: ${hud.placed.map((i) => hud.tiles[i]).join("") || "none yet"}`}
              >
                {hud.tiles.map((_, at) => (
                  <span key={at} className={at < hud.locked ? "locked" : ""}>
                    {(hud.tiles[hud.placed[at] ?? -1] ?? "").toUpperCase()}
                  </span>
                ))}
              </div>
              <p>{hud.meaning}</p>
            </div>
            <div className="grab-tools">
              <button onClick={hint} disabled={hud.done}>
                <Lightbulb size={15} /> Letter <small>−{GRAB.HINT_COST}</small>
              </button>
              <button onClick={undo} disabled={hud.done || hud.placed.length <= hud.locked}>
                <Delete size={15} /> Delete
              </button>
            </div>
            <p className={`grab-note ${hud.note?.kind ?? ""}`} aria-live="polite">
              {hud.note?.text ?? ""}
            </p>
            <div className="grab-tiles" key={hud.turn} role="group" aria-label="Letter tiles">
              {hud.tiles.map((letter, i) => (
                <button
                  key={i}
                  disabled={hud.done || hud.placed.includes(i)}
                  onClick={() => place(i)}
                >
                  {letter.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        }
        loading="Shaking the letter bag…"
        ending={
          m.final?.won
            ? { title: "Every tile in place.", note: `${hud.solved} words spelt.` }
            : { title: "The tiles have settled.", note: `${hud.solved} of ${goal} words spelt.` }
        }
      />
    </div>
  );
}

/** Word Scale: drag three words into order from least to most. */
export function ScaleGame() {
  const m = useMission("scale", {
    create: createScale,
    advance: stepScale,
    result: (s) => ({
      over: s.outcome === "ended",
      won: s.solved >= SCALE.GOAL,
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? SCALE.DURATION),
      score: s?.score ?? 0,
      level: s?.difficulty.level ?? 2,
      solved: s?.solved ?? 0,
      trial: s?.trial ?? 1,
      by: s?.set.by ?? "",
      cards: s ? s.order.map((place) => ({ place, ...s.set.words[place]! })) : [],
      checked: s?.checked ?? null,
      gained: s?.gained ?? 0,
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "sorted") celebrate();
    },
  });
  useTicker(m);
  const { act, phase, hud } = m;
  const [peek, setPeek] = useState<number[]>([]);
  const [drag, setDrag] = useState<{ place: number; dy: number } | null>(null);
  const grip = useRef<{ row: number; y: number; h: number } | null>(null);
  useEffect(() => setPeek([]), [hud.trial]);
  const move = (from: number, to: number) => {
    if (act((s) => moveCard(s, from, to))) feedback("tap");
  };
  const submit = () => {
    const right = act(submitScale);
    if (right !== null) feedback(right ? "correct" : "wrong");
  };
  const solve = useCallback(() => {
    act((s) => {
      s.order.sort((a, b) => a - b);
      return submitScale(s);
    });
  }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  if (phase === "intro")
    return (
      <Intro
        icon={<ArrowDownUp size={40} />}
        title="Word Scale"
        onStart={m.start}
        seconds={SCALE.DURATION}
        game="scale"
      >
        <p>
          <b>Mission:</b> put {SCALE.GOAL} sets of words in order.{" "}
          <InfoTip label="How to play Word Scale">
            <b>How to play</b>
            <span>
              Three words describe the same thing, each a little stronger than the last. Drag them,
              or use the arrows, so the weakest is at the top and the strongest at the bottom, then
              submit. Tap “i” on a word to read its meaning.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  const open = hud.checked === null;
  return (
    <div className="mission-arcade mission-scale">
      <MissionLayout
        m={m}
        game="scale"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / SCALE.DURATION) * 100 },
          {
            label: `Sets in order ${hud.solved}${hud.solved < SCALE.GOAL ? ` of ${SCALE.GOAL}` : ""}`,
            value: (hud.solved / SCALE.GOAL) * 100,
            tone: "lift",
          },
        ]}
        scene={
          <div className="scale-board">
            <Chip label={`TRIAL ${hud.trial}`} score={hud.score} />
            <p className="scale-by">
              Order by <b>{hud.by}</b>
            </p>
            <span className="scale-end">LEAST</span>
            <ol className={`scale-cards ${open ? "" : hud.checked ? "right" : "wrong"}`}>
              {hud.cards.map((card, row) => {
                const shown = !open || peek.includes(card.place);
                const held = drag?.place === card.place;
                return (
                  <li
                    key={card.word}
                    className={`${held ? "held" : ""} ${open ? "" : card.place === row ? "ok" : "off"}`}
                    style={held ? { transform: `translateY(${drag.dy}px)` } : undefined}
                    onPointerDown={(e) => {
                      if (!open || (e.target as HTMLElement).closest("button")) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      grip.current = { row, y: e.clientY, h: e.currentTarget.offsetHeight + 8 };
                      setDrag({ place: card.place, dy: 0 });
                    }}
                    onPointerMove={(e) => {
                      const g = grip.current;
                      if (!g) return;
                      let dy = e.clientY - g.y;
                      const to = dy > g.h * 0.55 ? g.row + 1 : dy < -g.h * 0.55 ? g.row - 1 : g.row;
                      if (to !== g.row && to >= 0 && to < hud.cards.length) {
                        move(g.row, to);
                        g.y += (to - g.row) * g.h;
                        g.row = to;
                        dy = e.clientY - g.y;
                      }
                      setDrag({ place: card.place, dy });
                    }}
                    onPointerUp={() => {
                      grip.current = null;
                      setDrag(null);
                    }}
                    onPointerCancel={() => {
                      grip.current = null;
                      setDrag(null);
                    }}
                  >
                    {open && (
                      <span className="scale-arrows">
                        <button
                          aria-label={`Move ${card.word} up`}
                          disabled={row === 0}
                          onClick={() => move(row, row - 1)}
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          aria-label={`Move ${card.word} down`}
                          disabled={row === hud.cards.length - 1}
                          onClick={() => move(row, row + 1)}
                        >
                          <ArrowDown size={16} />
                        </button>
                      </span>
                    )}
                    <span className="scale-word">
                      <b>{card.word}</b>
                      {shown && <small>{card.meaning}</small>}
                    </span>
                    {open ? (
                      <button
                        className="scale-info"
                        aria-label={`Meaning of ${card.word}`}
                        aria-pressed={shown}
                        onClick={() =>
                          setPeek((p) =>
                            p.includes(card.place)
                              ? p.filter((x) => x !== card.place)
                              : [...p, card.place],
                          )
                        }
                      >
                        <Info size={18} />
                      </button>
                    ) : (
                      <span className="scale-mark">
                        {card.place === row ? <Check size={18} /> : card.place + 1}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            <span className="scale-end">MOST</span>
            <p className="scale-result" aria-live="polite">
              {open
                ? ""
                : hud.checked
                  ? `In order! +${hud.gained}`
                  : "Not quite. The numbers show where each word belongs."}
            </p>
            <button
              className="scale-submit"
              onClick={open ? submit : () => void act(nextScale)}
            >
              {open ? "SUBMIT" : "NEXT"}
            </button>
          </div>
        }
        loading="Setting out the cards…"
        ending={
          m.final?.won
            ? { title: "Perfectly weighed.", note: `${hud.solved} sets put in order.` }
            : { title: "The scale has stopped.", note: `${hud.solved} of ${SCALE.GOAL} sets put in order.` }
        }
      />
    </div>
  );
}

/** Root Finder: choose what a root means, then use roots to fill the gap in a longer word. */
export function RootsGame() {
  const m = useMission("roots", {
    create: createRoots,
    advance: stepRoots,
    result: (s) => ({
      over: s.outcome === "ended",
      won: s.solved >= ROOTS.GOAL,
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? ROOTS.DURATION),
      score: s?.score ?? 0,
      level: s?.difficulty.level ?? 2,
      solved: s?.solved ?? 0,
      trial: s?.trial ?? 1,
      kind: s?.q.kind ?? "meaning",
      root: s?.q.root.root ?? "",
      examples: s?.q.root.examples ?? [],
      parts: s?.q.root.parts ?? [],
      gap: s?.q.root.gap ?? 0,
      hint: s?.q.root.meaning ?? "",
      builtMeaning: s?.q.root.builtMeaning ?? "",
      options: s?.q.options ?? [],
      out: s?.out ?? [],
      right: s && s.wait > 0 ? s.q.answer : -1,
      gained: s?.gained ?? 0,
      bonus: s ? speedLeft(s) > 0 : true,
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "found") celebrate();
    },
  });
  useTicker(m);
  const { act, phase, hud } = m;
  const [clue, setClue] = useState<number | null>(null);
  useEffect(() => setClue(null), [hud.trial]);
  const choose = (i: number) => {
    const right = act((s) => chooseRoot(s, i));
    if (right !== null) feedback(right ? "correct" : "wrong");
  };
  const solve = useCallback(() => void act((s) => chooseRoot(s, s.q.answer)), [act]);
  useDebugHook(m.step, m.snapshot, solve);
  if (phase === "intro")
    return (
      <Intro
        icon={<Sprout size={40} />}
        title="Root Finder"
        onStart={m.start}
        seconds={ROOTS.DURATION}
        game="roots"
      >
        <p>
          <b>Mission:</b> get {ROOTS.GOAL} roots right.{" "}
          <InfoTip label="How to play Root Finder">
            <b>How to play</b>
            <span>
              A root is a small part that carries a meaning into many words. First choose what each
              root means; tap an example word for a clue. Then fill the gap in a longer word with
              the right root. A quick first answer scores a bonus.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  const done = hud.right >= 0;
  return (
    <div className="mission-arcade mission-roots">
      <MissionLayout
        m={m}
        game="roots"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / ROOTS.DURATION) * 100 },
          {
            label: `Roots right ${hud.solved}${hud.solved < ROOTS.GOAL ? ` of ${ROOTS.GOAL}` : ""}`,
            value: (hud.solved / ROOTS.GOAL) * 100,
            tone: "lift",
          },
        ]}
        scene={
          <div className="roots-board">
            <Chip label={`TRIAL ${hud.trial}`} score={hud.score} />
            <p className="roots-bonus">{done ? `+${hud.gained}` : hud.bonus ? "SPEED BONUS" : "NO SPEED BONUS"}</p>
            <h3 aria-live="polite">
              {hud.out.length && !done
                ? "Try again"
                : hud.kind === "meaning"
                  ? "What does this root mean?"
                  : "Fill in the missing root"}
            </h3>
            {hud.kind === "meaning" ? (
              <div className="roots-card" key={hud.trial}>
                <strong>{hud.root}</strong>
                <span>Used in words like</span>
                <div className="roots-examples">
                  {hud.examples.map((e, i) => (
                    <button key={e.word} aria-pressed={clue === i} onClick={() => setClue(i)}>
                      {e.word}
                    </button>
                  ))}
                </div>
                <p>
                  {clue === null
                    ? "Tap the example words above for clues"
                    : (hud.examples[clue]?.clue ?? "")}
                </p>
              </div>
            ) : (
              <div className="roots-build" key={hud.trial}>
                <div>
                  {hud.parts.map((part, i) => (
                    <span key={i} className={i === hud.gap ? "gap" : ""}>
                      {i === hud.gap ? (done ? part : "") : part}
                      {i === hud.gap && <small>{hud.hint}</small>}
                    </span>
                  ))}
                </div>
                <p>{hud.builtMeaning}</p>
              </div>
            )}
            <div className="roots-options" role="group" aria-label="Choices">
              {hud.options.map((option, i) => (
                <button
                  key={option}
                  className={i === hud.right ? "right" : ""}
                  disabled={done || hud.out.includes(i)}
                  onClick={() => choose(i)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        }
        loading="Digging for roots…"
        ending={
          m.final?.won
            ? { title: "Deep roots.", note: `${hud.solved} roots answered.` }
            : { title: "The digging is done for now.", note: `${hud.solved} of ${ROOTS.GOAL} roots answered.` }
        }
      />
    </div>
  );
}

const PAGE_LINES = 16;
/** Twin Words: circle the word or words on the notepad that mean the same as the one on top. */
export function TwinsGame({ words }: { words: Word[] }) {
  const m = useMission("twins", {
    create: (rng) => createTwins(words, rng),
    advance: stepTwins,
    result: (s) => ({
      over: s.outcome === "ended",
      won: s.solved >= TWINS.GOAL,
      score: s.score,
      stage: s.difficulty.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? TWINS.DURATION),
      score: s?.score ?? 0,
      level: s?.difficulty.level ?? 1,
      solved: s?.solved ?? 0,
      turn: s?.turn ?? 0,
      word: s?.q.word.word ?? "",
      options: s?.q.options ?? [],
      need: s?.q.twins.length ?? 1,
      circled: s?.circled ?? [],
      crossed: s?.crossed ?? null,
      // Once a wrong word is tapped the page shows which words were the twins.
      shown: s && s.crossed !== null ? s.q.twins : [],
      note: s?.note?.text ?? "",
    }),
    onEvent: (event, { celebrate }) => {
      if (event === "page") celebrate();
    },
  });
  useTicker(m);
  const { act, phase, hud } = m;
  const tap = (i: number) => {
    const verdict = act((s) => circle(s, i));
    if (verdict) feedback(verdict === "wrong" ? "wrong" : verdict === "done" ? "correct" : "tap");
  };
  const solve = useCallback(() => {
    act((s) => {
      for (const i of s.q.twins) circle(s, i);
    });
  }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(phase === "playing", (code) => {
    const i = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].indexOf(code);
    if (i < 0 || i >= hud.options.length) return false;
    tap(i);
    return true;
  });
  if (phase === "intro")
    return (
      <Intro
        icon={<NotebookPen size={40} />}
        title="Twin Words"
        onStart={m.start}
        seconds={TWINS.DURATION}
        game="twins"
      >
        <p>
          <b>Mission:</b> match {TWINS.GOAL} words with their twins.{" "}
          <InfoTip label="How to play Twin Words">
            <b>How to play</b>
            <span>
              The word at the top of the notepad has one or two twins in the list: words that mean
              the same. Tap them. The boxes beside the word show how many to find. Quick answers
              score a bonus and fill the page; a wrong tap turns the page.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  const filled = Math.round((Math.min(hud.solved, TWINS.GOAL) / TWINS.GOAL) * PAGE_LINES);
  return (
    <div className="mission-arcade mission-twins">
      <MissionLayout
        m={m}
        game="twins"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / TWINS.DURATION) * 100 },
          {
            label: `Words matched ${hud.solved}${hud.solved < TWINS.GOAL ? ` of ${TWINS.GOAL}` : ""}`,
            value: (hud.solved / TWINS.GOAL) * 100,
            tone: "lift",
          },
        ]}
        scene={
          <div className="twins-desk">
            <Chip label={`WORD ${hud.turn + 1}`} score={hud.score} />
            <div className="twins-page">
              <b>Level {hud.level}</b>
              <div className="twins-lines" aria-hidden="true">
                {Array.from({ length: PAGE_LINES }, (_, i) => (
                  <i key={i} className={i >= PAGE_LINES - filled ? "on" : ""} />
                ))}
              </div>
              <div className="twins-pad" key={hud.turn}>
                <header>
                  <strong>{hud.word}</strong>
                  <span aria-label={`${hud.circled.length} of ${hud.need} found`}>
                    {Array.from({ length: hud.need }, (_, i) => (
                      <i key={i} className={i < hud.circled.length ? "on" : ""}>
                        {i < hud.circled.length && <Check size={14} />}
                      </i>
                    ))}
                  </span>
                </header>
                {hud.options.map((option, i) => {
                  const state = hud.circled.includes(i)
                    ? "circled"
                    : hud.crossed === i
                      ? "crossed"
                      : hud.shown.includes(i)
                        ? "missed"
                        : "";
                  return (
                    <button
                      key={option}
                      className={state}
                      disabled={hud.crossed !== null || hud.circled.includes(i)}
                      onClick={() => tap(i)}
                    >
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="twins-note" aria-live="polite">
              {hud.note}
            </p>
          </div>
        }
        loading="Opening the notepad…"
        ending={
          m.final?.won
            ? { title: "A full page of twins.", note: `${hud.solved} words matched.` }
            : { title: "Pens down.", note: `${hud.solved} of ${TWINS.GOAL} words matched.` }
        }
      />
    </div>
  );
}
