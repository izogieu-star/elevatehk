import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Check, Gem, Lock, Mountain, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Account } from "@/lib/quest-queries";
import {
  PATH_LENGTH,
  sectionOf,
  chapterOf,
  climbPosition,
  standingStone,
  wordsFound,
  unitOf,
  unitComplete,
  unitsOf,
} from "@/lib/quest-path";
import { feedback } from "@/lib/feedback";
import { Staircase } from "./staircase";
/** Development only: `?climb=3` shows the staircase as if three steps were finished. */
function previewPosition() {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("climb");
  const n = value === null ? NaN : Number(value);
  return Number.isInteger(n) && n >= 0 && n <= PATH_LENGTH ? n : null;
}
const KIND = {
  meet: "New words",
  match: "Match sprint",
  blank: "Fill the gap",
  spelling: "Spelling",
};
/**
 * The staircase with the stone the learner is looking at. Passed stones can be picked again,
 * in the 3D view or in the row of stones; stones above stay hidden until they are reached.
 */
export function ClimbPanel({ account }: { account: Account }) {
  const chapter = chapterOf(account.profile.chapter);
  const section = sectionOf(chapter);
  const position = previewPosition() ?? climbPosition(account.steps, chapter);
  const top = Math.min(position, PATH_LENGTH - 1);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked !== null && picked <= top ? picked : top;
  const finished = position >= PATH_LENGTH;
  const atSummit = finished && picked === null;
  const step = chapter.steps[selected];
  const replay = selected < position;
  const found = wordsFound(position, chapter);
  const unit = unitOf(chapter, selected);
  const unitDone = unitComplete(unit, account.steps, chapter);
  const pick = (index: number) => {
    if (index > top) return;
    feedback("tap");
    setPicked(index === top && !finished ? null : index);
  };
  return (
    <section className="climb-panel" aria-labelledby="climb-title">
      <div className="climb-view">
        <Staircase
          key={chapter.id}
          userId={account.profile.id}
          chapter={chapter.id}
          position={position}
          stand={atSummit ? position : standingStone(selected, position)}
          onSelect={pick}
        />
        <div className="climb-copy">
          <span className="quest-label">
            <Mountain size={14} /> SECTION {section} · {chapter.title.toUpperCase()}
          </span>
          <p className="unit-trail" aria-label={`Unit ${unitsOf(chapter).findIndex((u) => u.id === unit.id) + 1} of 3: ${unit.title}`}>
            {unitsOf(chapter).map((u, i) => {
              const done = unitComplete(u, account.steps, chapter);
              const here = u.id === unit.id;
              return (
                <span key={u.id} className={`unit-node ${done ? "done" : ""} ${here ? "here" : ""}`}>
                  {done ? <Check size={12} /> : i + 1}
                  <small>{u.title}</small>
                </span>
              );
            })}
          </p>
          {atSummit || !step ? (
            <>
              <h2 id="climb-title">You reached the top of Section {section}.</h2>
              <p>Tap any stone to play it again.</p>
              <Link to="/learn" search={{ review: true }} className="primary-button">
                Review your words <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <h2 id="climb-title">
                Stone {selected + 1} of {PATH_LENGTH}
                <br />
                {step.title}
              </h2>
              <p className="unit-tag">
                UNIT {unitsOf(chapter).findIndex((u) => u.id === unit.id) + 1}: {unit.title.toUpperCase()}
                {unitDone ? " · CROWNED" : ""}
              </p>
              <p>
                {KIND[step.kind]} · {step.detail}
              </p>
              <Link to="/learn" search={{ step: selected + 1 }} className="primary-button">
                {replay ? (
                  <>
                    Play this stone again <RotateCcw size={16} />
                  </>
                ) : (
                  <>
                    {position ? "Keep climbing" : "Take the first step"} <ArrowRight size={17} />
                  </>
                )}
              </Link>
              {replay && (
                <button className="text-button climb-return" onClick={() => setPicked(null)}>
                  <ArrowUp size={14} /> Back to my top stone
                </button>
              )}
            </>
          )}
          <p className="found-row" aria-label={`${found} of ${chapter.size} words found`}>
            {Array.from({ length: chapter.size }, (_, i) => (
              <Gem key={i} size={15} className={i < found ? "found" : ""} aria-hidden="true" />
            ))}
            <span>
              {found} of {chapter.size} words found
            </span>
          </p>
        </div>
      </div>
      <ol className="stone-row" aria-label="Stones in this section">
        {chapter.steps.map((s, i) => {
          const state = i < position ? "done" : i === position ? "current" : "locked";
          return (
            <li key={s.id}>
              <button
                className={`stone-chip ${state} ${i === selected && !atSummit ? "picked" : ""}`}
                disabled={state === "locked"}
                aria-current={i === selected && !atSummit ? "step" : undefined}
                aria-label={
                  state === "locked"
                    ? `Stone ${i + 1}: still hidden in the clouds`
                    : `Stone ${i + 1}: ${s.title}, ${state === "done" ? "climbed, tap to play again" : "your next stone"}`
                }
                onClick={() => pick(i)}
              >
                {state === "done" ? (
                  <Check size={15} />
                ) : state === "locked" ? (
                  <Lock size={12} />
                ) : (
                  i + 1
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
