import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Lock, Mountain } from "lucide-react";
import type { ReactNode } from "react";
import type { Account } from "@/lib/quest-queries";
import { PATH_STEPS, climbPosition, type StepId } from "@/lib/quest-path";
import { Staircase } from "./staircase";
function StepLink({
  id,
  className,
  children,
}: {
  id: StepId;
  className: string;
  children: ReactNode;
}) {
  if (id === "tech-email:writing" || id === "tech-email:revision")
    return (
      <Link to="/writing" className={className}>
        {children}
      </Link>
    );
  const mode =
    id === "digital-world:meaning" ? "learn" : id === "digital-world:blank" ? "blank" : "spelling";
  return (
    <Link to="/learn" search={{ mode }} className={className}>
      {children}
    </Link>
  );
}
/** Development only: `?climb=3` shows the staircase as if three steps were finished. */
function previewPosition() {
  if (!import.meta.env.DEV || typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("climb");
  const n = value === null ? NaN : Number(value);
  return Number.isInteger(n) && n >= 0 && n <= PATH_STEPS.length ? n : null;
}
/** The staircase with the learner's next step and the full list of steps in this section. */
export function ClimbPanel({ account }: { account: Account }) {
  const position = previewPosition() ?? climbPosition(account.steps);
  const next = PATH_STEPS[position];
  return (
    <section className="climb-panel" aria-labelledby="climb-title">
      <div className="climb-view">
        <Staircase userId={account.profile.id} position={position} />
        <div className="climb-copy">
          <span className="quest-label">
            <Mountain size={14} /> SECTION 1 · OUR DIGITAL WORLD
          </span>
          {next ? (
            <>
              <h2 id="climb-title">
                Step {position + 1} of {PATH_STEPS.length}
                <br />
                {next.title}
              </h2>
              <p>{next.detail}</p>
              <StepLink id={next.id} className="primary-button">
                {position ? "Keep climbing" : "Take the first step"} <ArrowRight size={17} />
              </StepLink>
            </>
          ) : (
            <>
              <h2 id="climb-title">You reached the top of Section 1.</h2>
              <p>Every stone climbed. New sections will rise from the clouds here.</p>
              <Link to="/learn" search={{ review: true }} className="primary-button">
                Review your words <ArrowRight size={17} />
              </Link>
            </>
          )}
        </div>
      </div>
      <ol className="climb-steps">
        {PATH_STEPS.map((step, i) => {
          const state = i < position ? "done" : i === position ? "current" : "locked";
          const body = (
            <>
              <span className="climb-dot">
                {state === "done" ? (
                  <Check size={14} />
                ) : state === "locked" ? (
                  <Lock size={12} />
                ) : (
                  i + 1
                )}
              </span>
              <span>
                <b>{step.title}</b>
                <small>
                  {step.kind}
                  {state === "done"
                    ? " · Climbed"
                    : state === "current"
                      ? " · Your next stone"
                      : ""}
                </small>
              </span>
            </>
          );
          return (
            <li key={step.id} className={state}>
              {state === "locked" ? (
                <span className="climb-step" aria-disabled="true">
                  {body}
                </span>
              ) : (
                <StepLink id={step.id} className="climb-step">
                  {body}
                </StepLink>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
