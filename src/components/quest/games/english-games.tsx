import { lazy, useCallback, useEffect, useState } from "react";
import { ArrowRight, Ear, Lightbulb, PackageCheck, Ship, Sparkles, Volume2 } from "lucide-react";
import type { Word } from "@/lib/quest-queries";
import { feedback, speak } from "@/lib/feedback";
import { Intro, MissionLayout, useDebugHook, useKeys, useMission } from "../game-frame";
import { InfoTip } from "../info-tip";
import { BEACON, answerBeacon, createBeacon, stepBeacon } from "@/game/sim/beacon";
import { BRIDGE_GAME, createBridge, pickBridgeTile, removeBridgeTile, stepBridge, submitBridge } from "@/game/sim/bridge";
import { CARGO, CARGO_TYPES, answerCargo, createCargo, stepCargo, type CargoType } from "@/game/sim/cargo";
import { RHYME, answerRhyme, createRhyme, stepRhyme, type SoundWord } from "@/game/sim/rhyme";

const BeaconScene = lazy(() => import("@/game/scene/english-scenes").then((m) => ({ default: m.BeaconScene })));
const BridgeScene = lazy(() => import("@/game/scene/english-scenes").then((m) => ({ default: m.BridgeScene })));
const CargoScene = lazy(() => import("@/game/scene/english-scenes").then((m) => ({ default: m.CargoScene })));
const RhymeScene = lazy(() => import("@/game/scene/english-scenes").then((m) => ({ default: m.RhymeScene })));

export function BeaconGame({ words }: { words: Word[] }) {
  const [typed, setTyped] = useState("");
  const m = useMission("beacon", {
    create: (rng) => createBeacon(words, rng),
    advance: stepBeacon,
    result: (s) => ({ over: s.outcome === "ended", won: s.ships >= BEACON.GOAL, score: s.score, stage: s.difficulty.top, bestRun: s.difficulty.bestRun }),
    view: (s) => ({ seconds: Math.ceil(s?.left ?? BEACON.DURATION), score: s?.score ?? 0, ships: s?.ships ?? 0, level: s?.difficulty.level ?? 2, turn: s?.turn ?? 0, sound: s?.current.word ?? "", meaning: s?.current.meaning ?? "", note: s?.note?.text ?? "", waiting: (s?.wait ?? 0) > 0 }),
    onEvent: (event, { celebrate }) => { feedback(event === "dock" ? "correct" : event === "mist" ? "wrong" : "land"); if (event === "dock") celebrate(); },
  });
  const { act, sim } = m;
  useEffect(() => { if (m.phase === "playing" && m.hud.sound) { setTyped(""); speak(m.hud.sound); } }, [m.phase, m.hud.turn, m.hud.sound]);
  const solve = useCallback(() => { act((s, rng) => answerBeacon(s, s.current.word, rng)); }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => { if (code === "Space") { speak(m.hud.sound); return true; } return false; });
  if (m.phase === "intro") return <Intro icon={<Ship size={40} />} title="Beacon Keeper" onStart={m.start} seconds={BEACON.DURATION} game="beacon"><p><b>Mission:</b> guide {BEACON.GOAL} ships home with your spelling. <InfoTip label="How to play Beacon Keeper"><span>Listen to the word, then type its spelling. Correct answers brighten the beam and bring a ship into harbour.</span></InfoTip></p></Intro>;
  const { hud } = m;
  return <div className="mission-beacon"><MissionLayout m={m} game="beacon" status={`Level ${hud.level} · ${hud.seconds}s · Score ${hud.score}`} meters={[{ label: "Time left", value: hud.seconds / BEACON.DURATION * 100 }, { label: `Ships home ${hud.ships} of ${BEACON.GOAL}`, value: hud.ships / BEACON.GOAL * 100, tone: "lift" }]} prompt={<div className="beacon-prompt"><button className="listen-prompt" onClick={() => speak(hud.sound)}><Ear size={24} /> Hear the word</button><button className="secondary-button" onClick={() => speak(hud.sound, true)}>Slow</button><InfoTip label="Word meaning hint"><span>{hud.meaning}</span></InfoTip></div>} scene={<BeaconScene sim={sim} step={m.step} onReady={m.markReady} />} loading="Lighting the beacon…" ending={m.final?.won ? { title: "Every ship is home.", note: `${hud.ships} ships guided safely through the mist.` } : { title: "The watch is over.", note: `${hud.ships} of ${BEACON.GOAL} ships reached harbour.` }}><form className="dictation-form" onSubmit={(e) => { e.preventDefault(); if (act((s, rng) => answerBeacon(s, typed, rng))) setTyped(""); }}><label htmlFor="beacon-answer">Spell the word</label><div><input id="beacon-answer" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} required disabled={hud.waiting} /><button className="primary-button" disabled={hud.waiting}>Light the way <ArrowRight size={15} /></button></div></form><p className="mission-note" aria-live="polite">{hud.note}</p></MissionLayout></div>;
}

export function BridgeGame({ words }: { words: Word[] }) {
  const m = useMission("bridge", {
    create: (rng) => createBridge(words, rng),
    advance: stepBridge,
    result: (s) => ({ over: s.outcome === "ended", won: s.bridges >= BRIDGE_GAME.GOAL, score: s.score, stage: s.difficulty.top, bestRun: s.difficulty.bestRun }),
    view: (s) => ({ seconds: Math.ceil(s?.left ?? BRIDGE_GAME.DURATION), score: s?.score ?? 0, bridges: s?.bridges ?? 0, level: s?.difficulty.level ?? 2, tiles: s?.tiles ?? [], chosen: s?.chosen ?? [], note: s?.note?.text ?? "", waiting: (s?.wait ?? 0) > 0 }),
    onEvent: (event, { celebrate }) => { feedback(event === "laid" ? "correct" : event === "wobble" ? "wrong" : "land"); if (event === "laid") celebrate(); },
  });
  const { act } = m;
  const solve = useCallback(() => { act((s, rng) => { const left = [...s.tiles.keys()]; s.chosen = s.current.example.split(/\s+/).map((word) => { const at = left.findIndex((i) => s.tiles[i] === word); return left.splice(at, 1)[0]!; }); return submitBridge(s, rng); }); }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  if (m.phase === "intro") return <Intro icon={<Sparkles size={40} />} title="Sentence Bridge" onStart={m.start} seconds={BRIDGE_GAME.DURATION} game="bridge"><p><b>Mission:</b> lay {BRIDGE_GAME.GOAL} sentence-spans. <InfoTip label="How to play Sentence Bridge"><span>Tap tiles in sentence order. Tap a tile in your answer to put it back. A correct sentence becomes a solid bridge span.</span></InfoTip></p></Intro>;
  const { hud } = m;
  return <div className="mission-bridge"><MissionLayout m={m} game="bridge" status={`Level ${hud.level} · ${hud.seconds}s · Score ${hud.score}`} meters={[{ label: "Time left", value: hud.seconds / BRIDGE_GAME.DURATION * 100 }, { label: `Bridge spans ${hud.bridges} of ${BRIDGE_GAME.GOAL}`, value: hud.bridges / BRIDGE_GAME.GOAL * 100, tone: "lift" }]} scene={<BridgeScene sim={m.sim} step={m.step} onReady={m.markReady} />} loading="Raising the word-planks…" ending={m.final?.won ? { title: "The bridge holds.", note: "Every sentence is in its place." } : { title: "The crossing waits.", note: `${hud.bridges} of ${BRIDGE_GAME.GOAL} spans completed.` }}><div className="sentence-builder game-sentence"><div className="sentence-answer" aria-label="Your sentence">{!hud.chosen.length && <span>Your sentence…</span>}{hud.chosen.map((tile, position) => <button key={`${tile}-${position}`} disabled={hud.waiting} onClick={() => act((s) => removeBridgeTile(s, position))}>{hud.tiles[tile]}</button>)}</div><div className="word-bank sentence-tiles">{hud.tiles.map((tile, i) => <button key={`${tile}-${i}`} disabled={hud.waiting || hud.chosen.includes(i)} onClick={() => { if (act((s) => pickBridgeTile(s, i))) feedback("tap"); }}>{tile}</button>)}</div><button className="primary-button" disabled={hud.waiting || hud.chosen.length !== hud.tiles.length} onClick={() => act(submitBridge)}>Lay this span <ArrowRight size={15} /></button></div><p className="mission-note" aria-live="polite">{hud.note}</p></MissionLayout></div>;
}

export function CargoGame({ words }: { words: Word[] }) {
  const m = useMission("cargo", {
    create: (rng) => createCargo(words, rng),
    advance: stepCargo,
    result: (s) => ({ over: s.outcome === "ended", won: s.loaded >= CARGO.GOAL, score: s.score, stage: s.difficulty.top, bestRun: s.difficulty.bestRun }),
    view: (s) => ({ seconds: Math.ceil(s?.left ?? CARGO.DURATION), score: s?.score ?? 0, loaded: s?.loaded ?? 0, level: s?.difficulty.level ?? 2, note: s?.note?.text ?? "", waiting: (s?.wait ?? 0) > 0 }),
    onEvent: (event, { celebrate }) => { feedback(event === "loaded" ? "correct" : event === "returned" ? "wrong" : "land"); if (event === "loaded") celebrate(); },
  });
  const { act } = m;
  const solve = useCallback(() => { act((s, rng) => answerCargo(s, s.current.part as CargoType, rng)); }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  useKeys(m.phase === "playing", (code) => { const i = ["Digit1", "Digit2", "Digit3"].indexOf(code); if (i < 0) return false; act((s, rng) => answerCargo(s, CARGO_TYPES[i]!, rng)); return true; });
  if (m.phase === "intro") return <Intro icon={<PackageCheck size={40} />} title="Cargo Sort" onStart={m.start} seconds={CARGO.DURATION} game="cargo"><p><b>Mission:</b> load {CARGO.GOAL} word-crates onto the right ferries. <InfoTip label="How to play Cargo Sort"><span>Choose whether each word is a noun, verb or adjective. Wrong cargo returns with its correct class.</span></InfoTip></p></Intro>;
  const { hud } = m;
  return <div className="mission-cargo"><MissionLayout m={m} game="cargo" status={`Level ${hud.level} · ${hud.seconds}s · Score ${hud.score}`} meters={[{ label: "Time left", value: hud.seconds / CARGO.DURATION * 100 }, { label: `Crates loaded ${hud.loaded} of ${CARGO.GOAL}`, value: hud.loaded / CARGO.GOAL * 100, tone: "lift" }]} scene={<CargoScene sim={m.sim} step={m.step} onReady={m.markReady} />} loading="Opening the harbour…" ending={m.final?.won ? { title: "The ferries are away.", note: `${hud.loaded} crates sorted and loaded.` } : { title: "Harbour closed.", note: `${hud.loaded} of ${CARGO.GOAL} crates loaded.` }}><div className="cargo-buttons">{CARGO_TYPES.map((part, i) => <button key={part} className="secondary-button" disabled={hud.waiting} onClick={() => act((s, rng) => answerCargo(s, part, rng))}>{i + 1} · {part}</button>)}</div><p className="mission-note" aria-live="polite">{hud.note}</p></MissionLayout></div>;
}

export function RhymeGame({ bank }: { bank: SoundWord[] }) {
  const m = useMission("rhyme", {
    create: (rng) => createRhyme(bank, rng),
    advance: stepRhyme,
    result: (s) => ({ over: s.outcome === "ended", won: s.popped >= RHYME.GOAL, score: s.score, stage: s.difficulty.top, bestRun: s.difficulty.bestRun }),
    view: (s) => ({ seconds: Math.ceil(s?.left ?? RHYME.DURATION), score: s?.score ?? 0, popped: s?.popped ?? 0, level: s?.difficulty.level ?? 2, target: s?.question.target.word ?? "", kind: s?.question.kind ?? "rhyme", options: s?.question.options ?? [], note: s?.note?.text ?? "", waiting: (s?.wait ?? 0) > 0 }),
    onEvent: (event, { celebrate }) => { feedback(event === "pop" ? "pop" : event === "wobble" ? "wrong" : "land"); if (event === "pop") celebrate(); },
  });
  const { act } = m;
  useEffect(() => { if (m.phase === "playing" && m.hud.target) speak(m.hud.target); }, [m.phase, m.hud.target]);
  const solve = useCallback(() => { act((s, rng) => answerRhyme(s, s.question.answer, rng)); }, [act]);
  useDebugHook(m.step, m.snapshot, solve);
  if (m.phase === "intro") return <Intro icon={<Volume2 size={40} />} title="Rhyme Balloons" onStart={m.start} seconds={RHYME.DURATION} game="rhyme"><p><b>Mission:</b> match {RHYME.GOAL} sound-balloons. <InfoTip label="How to play Rhyme Balloons"><span>Listen to the prompt. Choose the balloon that rhymes or begins with the same sound. Every word comes from phonics sets you have opened.</span></InfoTip></p></Intro>;
  const { hud } = m;
  return <div className="mission-rhyme"><MissionLayout m={m} game="rhyme" status={`Level ${hud.level} · ${hud.seconds}s · Score ${hud.score}`} meters={[{ label: "Time left", value: hud.seconds / RHYME.DURATION * 100 }, { label: `Sound-balloons ${hud.popped} of ${RHYME.GOAL}`, value: hud.popped / RHYME.GOAL * 100, tone: "lift" }]} prompt={<div className="rhyme-prompt"><button className="listen-prompt" onClick={() => speak(hud.target)}><Ear size={24} /> Hear “{hud.target}”</button><span>Find the {hud.kind === "rhyme" ? "rhyme" : "same first sound"}</span></div>} scene={<RhymeScene sim={m.sim} step={m.step} onReady={m.markReady} />} loading="Gathering the sound-balloons…" ending={m.final?.won ? { title: "The sky-boat flies.", note: `${hud.popped} matching sounds found.` } : { title: "The balloons are tethered.", note: `${hud.popped} of ${RHYME.GOAL} matching sounds found.` }}><div className="rhyme-buttons">{hud.options.map((word, i) => <button key={word.word} className="secondary-button" disabled={hud.waiting} onClick={() => act((s, rng) => answerRhyme(s, i, rng))}>{word.picture && <span aria-hidden="true">{word.picture} </span>}{word.word}</button>)}</div><p className="mission-note" aria-live="polite">{hud.note}</p></MissionLayout></div>;
}
