import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Gem,
  Volume2,
  PencilLine,
  Lock,
} from "lucide-react";
import { accountOptions, contentOptions, statsOf, type Word } from "@/lib/quest-queries";
import { completeQuiz, completeStep, personalizedExample } from "@/lib/quest.functions";
import { hkDay, mastery, matchesAnswer } from "@/lib/quest-rules";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play, speak } from "@/lib/feedback";
import {
  canPlay,
  climbPosition,
  stepWords,
  wordsFound,
  MATCH_GOAL,
  PATH_STEPS,
  SECTION_WORDS,
} from "@/lib/quest-path";
import { Celebration } from "@/components/quest/celebrate";
import { ClimbPanel } from "@/components/quest/climb";
import { Staircase } from "@/components/quest/staircase";
import MatchGame from "@/components/quest/games/match";
export const Route = createFileRoute("/_authenticated/learn")({
  validateSearch: z.object({ step: z.number().optional(), review: z.boolean().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentOptions()),
  head: () => pageHead("Our digital world"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "Lessons could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Lesson not found.</p>,
  component: Learn,
});
type Answer = { wordId: string; answer: string };
type Saved = { correct: number; total: number; xp: number; first?: boolean };
function Learn() {
  const { data: content } = useSuspenseQuery(contentOptions());
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const position = climbPosition(account.steps);
  // Only words already uncovered on the staircase are ever shown or used as choices.
  const found = content.words.slice(0, wordsFound(position));
  const index = (search.step ?? 0) - 1;
  const step = canPlay(index, position) ? PATH_STEPS[index] : undefined;
  const due = found.filter((w) =>
    account.reviews.some((r) => r.word_id === w.id && r.due_date <= hkDay()),
  );
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      {search.review ? (
        <>
          <SectionTitle
            eyebrow="A LITTLE REFRESHER"
            title="Words worth another look."
            description="Bring yesterday’s words into today."
          />
          <BackToStairs />
          {due.length ? (
            <ReviewRound words={due} pool={found} />
          ) : (
            <div className="panel">
              <CheckCircle2 size={32} />
              <h2 style={{ marginTop: 15 }}>All caught up.</h2>
              <p style={{ marginTop: 12 }}>
                No words are due for review yet. Keep climbing and we’ll bring words back at the
                right time.
              </p>
              <Link to="/learn" className="primary-button" style={{ marginTop: 20 }}>
                Back to the staircase <ArrowRight size={17} />
              </Link>
            </div>
          )}
        </>
      ) : step ? (
        <>
          <SectionTitle
            eyebrow={`STONE ${index + 1} OF ${PATH_STEPS.length} · OUR DIGITAL WORLD`}
            title={step.title}
            description={step.detail}
          />
          <BackToStairs />
          <StepRunner key={step.id} index={index} words={content.words} pool={found} />
        </>
      ) : (
        <>
          <SectionTitle
            eyebrow="VOCABULARY · TECHNOLOGY"
            title="Our digital world."
            description="Climb a stone, uncover a few words. What’s higher up stays hidden until you get there."
          />
          <ClimbPanel account={account} />
          <WordCollection words={found} />
          <Link to="/writing" className="bonus-quest">
            <span className="activity-icon peach">
              <PencilLine size={22} />
            </span>
            <span>
              <span className="tiny-tag">BONUS QUEST · OPTIONAL</span>
              <b>Write a short email with your new words</b>
              <small>Only if you feel like it. Never needed to climb or keep your streak.</small>
            </span>
            <span className="reward">+50 XP</span>
          </Link>
        </>
      )}
    </Shell>
  );
}
function BackToStairs() {
  return (
    <Link to="/learn" className="text-button game-back">
      <ArrowLeft size={14} />
      Back to the staircase
    </Link>
  );
}
/** The words the learner has uncovered so far, with how strong each one is. The rest stay hidden. */
function WordCollection({ words }: { words: Word[] }) {
  const { data: account } = useSuspenseQuery(accountOptions());
  const hidden = SECTION_WORDS - words.length;
  return (
    <section className="panel word-collection" aria-labelledby="collection-title">
      <h2 id="collection-title">My word collection</h2>
      <p>
        {words.length
          ? "Every word you uncover lands here. Play stones again to make them stronger."
          : "Empty for now. Your first stone hides three words."}
      </p>
      <ul>
        {words.map((w) => {
          const review = account.reviews.find((r) => r.word_id === w.id);
          const m = mastery(review?.stage ?? 0, review?.correct ?? true);
          return (
            <li key={w.id}>
              <button
                onClick={() => speak(w.word)}
                aria-label={`${w.word}, ${m.label}. Tap to hear it.`}
              >
                <b>{w.word}</b>
                <span lang="zh-Hant">{w.gloss}</span>
                <span className="mastery" data-level={m.level}>
                  {[1, 2, 3, 4].map((n) => (
                    <i key={n} className={n <= m.level ? "on" : ""} />
                  ))}
                  {m.label}
                </span>
              </button>
            </li>
          );
        })}
        {Array.from({ length: hidden }, (_, i) => (
          <li key={`hidden-${i}`} className="hidden-word" aria-hidden={i > 0}>
            <span>
              <Lock size={14} />
              {i === 0 && <span className="sr-only">{hidden} words still hidden</span>}
              <b>? ? ?</b>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
function StepRunner({ index, words, pool }: { index: number; words: Word[]; pool: Word[] }) {
  const step = PATH_STEPS[index]!;
  const mine = stepWords(index, words);
  const finish = useServerFn(completeStep);
  const [checking, setChecking] = useState(false);
  const submit = (answers: Answer[]) => finish({ data: { step: step.id, answers } });
  if (step.kind === "match")
    return (
      <div className="game-board">
        <MatchGame
          words={mine}
          step={step.id}
          goal={MATCH_GOAL[step.id]}
          after={<StepLinks index={index} />}
        />
      </div>
    );
  if (step.kind === "meet" && !checking)
    return <MeetWords words={mine} onDone={() => setChecking(true)} />;
  return (
    <WordPractice
      words={mine}
      pool={step.kind === "meet" ? [...pool.filter((w) => !mine.includes(w)), ...mine] : mine}
      mode={step.kind === "meet" ? "meaning" : step.kind}
      submit={submit}
      index={index}
    />
  );
}
/** Where to go after a stone: the next one if it is now open, or back to the staircase. */
function StepLinks({ index }: { index: number }) {
  const { data: account } = useSuspenseQuery(accountOptions());
  const next = index + 1;
  const open = canPlay(next, climbPosition(account.steps));
  return (
    <div className="button-row">
      {open && (
        <Link to="/learn" search={{ step: next + 1 }} className="primary-button">
          Next stone <ArrowRight size={17} />
        </Link>
      )}
      <Link to="/learn" className="secondary-button">
        Back to the staircase
      </Link>
    </div>
  );
}
/** New words are uncovered one crystal at a time. */
function MeetWords({ words, onDone }: { words: Word[]; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [example, setExample] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const personalize = useServerFn(personalizedExample);
  const ai = useMutation({ mutationFn: personalize, onSuccess: (r) => setExample(r.example) });
  const w = words[at];
  if (!w) return null;
  const last = at === words.length - 1;
  return (
    <div className="word-stage">
      <div className="crystal-row" aria-label={`Word ${at + 1} of ${words.length}`}>
        {words.map((x, i) => (
          <Gem key={x.id} size={20} className={i < at || (i === at && open) ? "found" : ""} />
        ))}
      </div>
      {open ? (
        <div className="word-card revealed" key={w.id}>
          <Celebration burst={burst} />
          <span className="tiny-tag">
            NEW WORD {at + 1} OF {words.length}
          </span>
          <h2>{w.word}</h2>
          <span className="word-part">{w.part}</span>
          <p className="gloss" lang="zh-Hant">
            {w.gloss}
          </p>
          <p>{w.meaning}</p>
          <p className="example">“{example ?? w.example}”</p>
          <div className="button-row">
            <button className="secondary-button" onClick={() => speak(w.word)}>
              <Volume2 size={14} /> Hear it
            </button>
            <button
              className="secondary-button"
              onClick={() => ai.mutate({ data: { wordId: w.id } })}
              disabled={ai.isPending}
            >
              <Sparkles size={14} />
              {ai.isPending ? "Finding your example…" : "Make the example more like me"}
            </button>
          </div>
          <ErrorNotice error={ai.error} />
          {ai.data && !ai.data.personalized && (
            <p style={{ fontSize: 10, marginTop: 10 }}>
              Prepared example · personalized examples are unavailable right now.
            </p>
          )}
        </div>
      ) : (
        <button
          className="word-card crystal-card"
          key={`hidden-${w.id}`}
          onClick={() => {
            setOpen(true);
            setBurst((b) => b + 1);
            play("gem");
            speak(w.word);
          }}
        >
          <span className="crystal" aria-hidden="true">
            <Gem size={56} />
          </span>
          <span className="tiny-tag">
            HIDDEN WORD {at + 1} OF {words.length}
          </span>
          <b>Tap the crystal to uncover it</b>
        </button>
      )}
      <div className="word-controls">
        <span />
        <span>
          {at + 1} / {words.length}
        </span>
        <button
          className="primary-button"
          disabled={!open}
          onClick={() => {
            setExample(null);
            ai.reset();
            if (last) onDone();
            else {
              setAt(at + 1);
              setOpen(false);
            }
          }}
        >
          {last ? "Quick check" : "Next crystal"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
function ReviewRound({ words, pool }: { words: Word[]; pool: Word[] }) {
  const review = useServerFn(completeQuiz);
  return (
    <WordPractice
      words={words}
      pool={pool}
      mode="meaning"
      submit={(answers) => review({ data: { answers } })}
    />
  );
}
/**
 * One round of questions. `index` is the staircase stone being played; without it the round
 * is a review. Wrong words come back once more at the end of the round.
 */
function WordPractice({
  words,
  pool,
  mode,
  submit,
  index,
}: {
  words: Word[];
  pool: Word[];
  mode: "meaning" | "blank" | "spelling";
  submit: (answers: Answer[]) => Promise<Saved>;
  index?: number;
}) {
  const [queue, setQueue] = useState(words);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(0);
  const { data: account } = useSuspenseQuery(accountOptions());
  const query = useQueryClient();
  const save = useMutation({
    mutationFn: submit,
    onSuccess: () => {
      play("complete");
      setBurst((b) => b + 1);
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  // The word bank for "fill the gap": this stone's words in a fixed, shuffled-looking order.
  const bank = useMemo(
    () => [...words].sort((a, b) => a.meaning.length - b.meaning.length || (a.id < b.id ? -1 : 1)),
    [words],
  );
  const w = queue[at];
  if (!w) return null;
  function check(value: string) {
    if (feedback !== null || !w) return;
    const ok = matchesAnswer(value, mode === "meaning" ? w.meaning : w.word);
    setFeedback(ok);
    play(ok ? "correct" : "wrong");
    if (ok) setBurst((b) => b + 1);
    setAnswers((old) => [...old, { wordId: w.id, answer: value }]);
    if (!ok && at < words.length) setQueue((old) => [...old, w]);
  }
  function next() {
    setFeedback(null);
    setAnswer("");
    if (at + 1 === queue.length) {
      setDone(true);
      save.mutate(answers);
    } else setAt(at + 1);
  }
  if (done)
    return (
      <div className="word-stage panel round-done">
        <Celebration burst={burst} />
        {index !== undefined && save.data && (
          <Staircase userId={account.profile.id} position={climbPosition(account.steps)} compact />
        )}
        <CheckCircle2 size={38} className="text-primary" />
        <h2 style={{ marginTop: 18 }}>
          {index === undefined
            ? "Fresh in your mind again."
            : save.data?.first === false
              ? "Stronger than last time."
              : "One stone higher."}
        </h2>
        <p style={{ marginTop: 14 }}>
          Mistakes are part of learning. Any word you missed will come back sooner.
        </p>
        {save.isPending ? (
          <p role="status">Saving your progress…</p>
        ) : save.data ? (
          <p className="success-notice">
            {save.data.correct} / {save.data.total} correct · +{save.data.xp} XP saved
          </p>
        ) : (
          <>
            <ErrorNotice error={save.error} />
            <button className="secondary-button" onClick={() => save.mutate(answers)}>
              Retry saving progress
            </button>
          </>
        )}
        {index !== undefined ? (
          <StepLinks index={index} />
        ) : (
          <div className="button-row">
            <Link to="/learn" className="primary-button">
              Back to the staircase <ArrowRight size={17} />
            </Link>
          </div>
        )}
      </div>
    );
  const others = pool.filter((x) => x.id !== w.id);
  const choices = [w, ...[0, 1].flatMap((n) => others[(at * 2 + n) % others.length] ?? [])]
    .filter((c, i, list) => list.indexOf(c) === i)
    .sort((a, b) => a.meaning.localeCompare(b.meaning));
  const blank = w.example.replace(new RegExp(w.word, "gi"), "_____");
  const given = answers[answers.length - 1]?.answer;
  return (
    <div className="word-stage">
      <div className="step-bar">
        <span style={{ width: `${(at / queue.length) * 100}%` }} />
      </div>
      <div
        className={`word-card ${feedback === true ? "is-right" : feedback === false ? "is-wrong" : ""}`}
        key={at}
      >
        <Celebration burst={burst} />
        <span className="tiny-tag">
          {mode === "meaning"
            ? "CHOOSE THE MATCHING MEANING"
            : mode === "blank"
              ? "TAP THE MISSING WORD"
              : "SPELL THE WORD"}
        </span>
        {mode === "meaning" ? (
          <>
            <h2>{w.word}</h2>
            <span className="word-part">{w.part}</span>
            <div className="quiz-options">
              {choices.map((c, i) => (
                <button
                  key={c.id}
                  disabled={feedback !== null}
                  className={
                    feedback === null
                      ? ""
                      : c.id === w.id
                        ? "right"
                        : given === c.meaning
                          ? "wrong"
                          : ""
                  }
                  onClick={() => check(c.meaning)}
                >
                  <span className="text-muted-foreground">{String.fromCharCode(65 + i)}. </span>
                  {c.meaning}
                </button>
              ))}
            </div>
          </>
        ) : mode === "blank" ? (
          <>
            <p className="example">{blank}</p>
            <div className="word-bank">
              {bank.map((c) => (
                <button
                  key={c.id}
                  disabled={feedback !== null}
                  className={
                    feedback === null
                      ? ""
                      : c.id === w.id
                        ? "right"
                        : given === c.word
                          ? "wrong"
                          : ""
                  }
                  onClick={() => check(c.word)}
                >
                  {c.word}
                </button>
              ))}
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              check(answer);
            }}
          >
            <h2 className="gloss" lang="zh-Hant">
              {w.gloss}
            </h2>
            <p style={{ marginTop: 15 }}>{w.meaning}</p>
            <p className="spell-hint">
              {w.word.length} letters, starting with “{w.word[0]}”
            </p>
            <div className="field">
              <label htmlFor="word-answer">Your answer</label>
              <input
                id="word-answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={feedback !== null}
              />
            </div>
            {feedback === null && <button className="primary-button">Check answer</button>}
          </form>
        )}
        {feedback !== null && (
          <div role="status" className={`answer-feedback ${feedback ? "" : "wrong"}`}>
            {feedback
              ? "That’s it! Nicely done."
              : `Not quite. The answer is “${mode === "meaning" ? w.meaning : w.word}”. We’ll try this word again.`}
          </div>
        )}
      </div>
      <div className="word-controls">
        <span />
        <span>
          {at + 1} / {queue.length} {at >= words.length ? "· second chance" : ""}
        </span>
        <button className="primary-button" disabled={feedback === null} onClick={next}>
          {at + 1 === queue.length ? "Finish round" : "Next word"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
