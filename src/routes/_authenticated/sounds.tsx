import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Lock, Volume2, X } from "lucide-react";
import { accountOptions, statsOf } from "@/lib/quest-queries";
import { finishSounds } from "@/lib/quest.functions";
import {
  PHONICS,
  SOUND_SETS,
  setIndex,
  soundOpen,
  soundPassed,
  soundRound,
  type SoundQuestion,
} from "@/lib/phonics";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play, speak } from "@/lib/feedback";
import { Celebration } from "@/components/quest/celebrate";
import { AngelCheer, Guide } from "@/components/quest/guide";
import { InfoTip } from "@/components/quest/info-tip";
import { SayButton } from "@/components/quest/say";
export const Route = createFileRoute("/_authenticated/sounds")({
  validateSearch: z.object({ set: z.string().optional() }),
  head: () => pageHead("Letter sounds"),
  component: Sounds,
});
const ASK: Record<SoundQuestion["kind"], string> = {
  hear: "LISTEN. WHICH WORD?",
  missing: "LISTEN. WHICH SOUND IS MISSING?",
  blend: "BLEND THE SOUNDS. WHICH PICTURE?",
};
function Sounds() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const done = account.finished.filter((k) => k.startsWith("phonics:")).map((k) => k.slice(8));
  const index = search.set ? setIndex(search.set) : -1;
  const set = soundOpen(index, done) ? SOUND_SETS[index] : undefined;
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      {set ? (
        <>
          <SectionTitle eyebrow={`SOUNDS · SET ${index + 1} OF ${SOUND_SETS.length}`} title={set.title} />
          <Link to="/sounds" className="text-button game-back">
            <ArrowLeft size={14} />
            All sound sets
          </Link>
          <SoundQuiz key={set.id} id={set.id} last={index === SOUND_SETS.length - 1} />
        </>
      ) : (
        <>
          <div className="section-heading">
            <p className="eyebrow">LETTER SOUNDS</p>
            <h1>
              Say it. Blend it.
              <InfoTip label="About letter sounds">
                <span>
                  Each set teaches a few letter sounds, then asks you to push them together into
                  words. Get {PHONICS.PASS} of {PHONICS.ROUND} right to open the next set.
                </span>
              </InfoTip>
            </h1>
          </div>
          <Link to="/learn" className="text-button game-back">
            <ArrowLeft size={14} />
            Back to the staircase
          </Link>
          <ol className="sound-sets">
            {SOUND_SETS.map((s, i) => {
              const open = soundOpen(i, done);
              const finished = done.includes(s.id);
              const body = (
                <>
                  <span className="tiny-tag">SET {i + 1}</span>
                  <b>{s.title}</b>
                  <small>
                    {finished ? (
                      <>
                        <Check size={14} /> Done · play again
                      </>
                    ) : open ? (
                      "10 questions · +20 XP"
                    ) : (
                      <>
                        <Lock size={13} /> Finish set {i} first
                      </>
                    )}
                  </small>
                </>
              );
              return (
                <li key={s.id}>
                  {open ? (
                    <Link
                      to="/sounds"
                      search={{ set: s.id }}
                      className={`sound-set ${finished ? "done" : ""}`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <span className="sound-set locked">{body}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Shell>
  );
}
function SoundQuiz({ id, last }: { id: string; last: boolean }) {
  const round = useMemo(() => soundRound(id), [id]);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [burst, setBurst] = useState(0);
  const [done, setDone] = useState(false);
  const [again, setAgain] = useState(0);
  const finish = useServerFn(finishSounds);
  const query = useQueryClient();
  const save = useMutation({
    mutationFn: (list: string[]) => finish({ data: { set: id, answers: list } }),
    onSuccess: (r) => {
      if (r.passed) {
        play("complete");
        setBurst((b) => b + 1);
      }
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  const q = round[at];
  const given = answers[at];
  const answered = given !== undefined;
  // A listening question says its word as soon as it appears; a blend question stays silent
  // until it is answered, so the child does the blending.
  useEffect(() => {
    if (q && !done && q.kind !== "blend") speak(q.word);
  }, [q, done, again]);
  if (!q) return null;
  function choose(option: string) {
    if (answered || !q) return;
    const ok = option === q.answer;
    play(ok ? "correct" : "wrong");
    if (ok) setBurst((b) => b + 1);
    setAnswers((old) => [...old, option]);
    if (q.kind === "blend") speak(q.word);
  }
  function next() {
    if (at + 1 === round.length) {
      setDone(true);
      save.mutate(answers);
    } else setAt(at + 1);
  }
  if (done) {
    const passed = save.data?.passed;
    return (
      <div className="word-stage panel round-done">
        <Celebration burst={burst} />
        {save.isPending ? (
          <p role="status">Saving your sounds…</p>
        ) : save.data ? (
          <>
            {passed ? (
              <AngelCheer title="Sounds learned!" line="You blended them all." />
            ) : (
              <AngelCheer title="Nearly there." line={`${PHONICS.PASS} right opens the next set.`} />
            )}
            <p className="success-notice">
              {save.data.correct} / {round.length} right
              {passed ? ` · +${save.data.xp} XP saved` : ""}
            </p>
          </>
        ) : (
          <>
            <ErrorNotice error={save.error} />
            <button className="secondary-button" onClick={() => save.mutate(answers)}>
              Retry saving
            </button>
          </>
        )}
        <div className="button-row">
          {save.data && !passed && (
            <button
              className="primary-button"
              onClick={() => {
                setAnswers([]);
                setAt(0);
                setDone(false);
                setAgain((n) => n + 1);
                save.reset();
              }}
            >
              Try again <ArrowRight size={17} />
            </button>
          )}
          {passed && !last && (
            <Link
              to="/sounds"
              search={{ set: SOUND_SETS[setIndex(id) + 1]?.id }}
              className="primary-button"
            >
              Next set <ArrowRight size={17} />
            </Link>
          )}
          <Link to="/sounds" className="secondary-button">
            All sound sets
          </Link>
        </div>
      </div>
    );
  }
  const right = given === q.answer;
  return (
    <div className="word-stage sound-stage">
      <div className="step-bar">
        <span style={{ width: `${(at / round.length) * 100}%` }} />
      </div>
      <Guide
        id="lyra"
        mood={!answered ? "start" : right ? "right" : "wrong"}
        line={!answered ? "Listen closely." : right ? "Lovely blending." : "Hear it once more."}
      />
      <div className={`word-card ${answered ? (right ? "is-right" : "is-wrong") : ""}`} key={at}>
        <Celebration burst={burst} />
        <span className="tiny-tag">{ASK[q.kind]}</span>
        {q.kind === "hear" && !answered ? (
          <button className="sound-listen" onClick={() => speak(q.word)} aria-label="Hear the word again">
            <Volume2 size={40} />
          </button>
        ) : (
          <div className="sound-tiles" aria-label={answered ? `The sounds of ${q.word}` : "The sounds"}>
            {q.sounds.map((s, i) => (
              <span key={i} className={q.gap === i && !answered ? "gap" : ""}>
                {q.gap === i && !answered ? "?" : s}
              </span>
            ))}
            {(q.kind !== "blend" || answered) && (
              <>
                <SayButton text={q.word} label="Hear the word" />
                <SayButton text={q.word} label="Hear the word slowly" slow />
              </>
            )}
          </div>
        )}
        <div className={`sound-options ${q.kind === "blend" ? "pictures" : ""}`}>
          {q.options.map((o) => (
            <button
              key={o}
              disabled={answered}
              aria-label={q.kind === "blend" ? `Picture: ${o}` : o}
              className={!answered ? "" : o === q.answer ? "right" : given === o ? "wrong" : ""}
              onClick={() => choose(o)}
            >
              {q.kind === "blend" ? <span aria-hidden="true">{q.pictures[o]}</span> : o}
              {answered && q.kind === "blend" && <small>{o}</small>}
              {answered && o === q.answer && <Check size={18} className="mark" aria-hidden="true" />}
              {answered && !right && given === o && <X size={18} className="mark" aria-hidden="true" />}
            </button>
          ))}
        </div>
        {answered && (
          <div role="status" className={`answer-feedback ${right ? "" : "wrong"}`}>
            {right ? "Yes! " : "Not this time. "}
            <b>{q.sounds.join(" · ")}</b> makes “{q.word}”.
          </div>
        )}
      </div>
      <div className="word-controls">
        <span />
        <span>
          {at + 1} / {round.length}
        </span>
        <button className="primary-button" disabled={!answered} onClick={next}>
          {at + 1 === round.length ? "Finish" : "Next"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
