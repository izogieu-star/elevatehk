import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Check, Gem, Lock, Mountain, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Account } from "@/lib/quest-queries";
import {
  PATH_STEPS,
  SECTION_WORDS,
  climbPosition,
  standingStone,
  wordsFound,
} from "@/lib/quest-path";
import { feedback } from "@/lib/feedback";
import { Staircase } from "./staircase";
/** Development only: `?climb=3` shows the staircase as if three steps were finished. */
function previewPosition() {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("climb");
  const n = value === null ? NaN : Number(value);
  return Number.isInteger(n) && n >= 0 && n <= PATH_STEPS.length ? n : null;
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
  const position = previewPosition() ?? climbPosition(account.steps);
  const top = Math.min(position, PATH_STEPS.length - 1);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked !== null && picked <= top ? picked : top;
  const finished = position >= PATH_STEPS.length;
  const atSummit = finished && picked === null;
  const step = PATH_STEPS[selected];
  const replay = selected < position;
  const found = wordsFound(position);
  const pick = (index: number) => {
    if (index > top) return;
    feedback("tap");
    setPicked(index === top && !finished ? null : index);
  };
  return (
    <section className="climb-panel" aria-labelledby="climb-title">
      <div className="climb-view">
        <Staircase
          userId={account.profile.id}
          position={position}
          stand={atSummit ? position : standingStone(selected, position)}
          onSelect={pick}
        />
        <div className="climb-copy">
          <span className="quest-label">
            <Mountain size={14} /> SECTION 1 · OUR DIGITAL WORLD
          </span>
          {atSummit || !step ? (
            <>
              <h2 id="climb-title">You reached the top of Section 1.</h2>
              <p>Every stone climbed. Tap any stone to play it again and keep your words strong.</p>
              <Link to="/learn" search={{ review: true }} className="primary-button">
                Review your words <ArrowRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <h2 id="climb-title">
                Stone {selected + 1} of {PATH_STEPS.length}
                <br />
                {step.title}
              </h2>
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
          <p className="found-row" aria-label={`${found} of ${SECTION_WORDS} words found`}>
            {Array.from({ length: SECTION_WORDS }, (_, i) => (
              <Gem key={i} size={15} className={i < found ? "found" : ""} aria-hidden="true" />
            ))}
            <span>
              {found} of {SECTION_WORDS} words found
            </span>
          </p>
        </div>
      </div>
      <ol className="stone-row" aria-label="Stones in this section">
        {PATH_STEPS.map((s, i) => {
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
