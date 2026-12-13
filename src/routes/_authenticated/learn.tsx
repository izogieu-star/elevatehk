import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { ArrowRight, ArrowLeft, Sparkles, BookOpen, CheckCircle2 } from "lucide-react";
import { accountOptions, contentOptions, statsOf, type Word } from "@/lib/quest-queries";
import { completeQuiz, personalizedExample } from "@/lib/quest.functions";
import { hkDay, matchesAnswer } from "@/lib/quest-rules";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play } from "@/lib/feedback";
import { climbPosition } from "@/lib/quest-path";
import { Celebration } from "@/components/quest/celebrate";
import { ClimbPanel } from "@/components/quest/climb";
import { Staircase } from "@/components/quest/staircase";
export const Route = createFileRoute("/_authenticated/learn")({
  validateSearch: z.object({ mode: z.string().optional(), review: z.boolean().optional() }),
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
function Learn() {
  const { data: content } = useSuspenseQuery(contentOptions());
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const mode = ["meaning", "blank", "spelling"].includes(search.mode ?? "")
    ? (search.mode as "meaning" | "blank" | "spelling")
    : search.mode === "learn" || search.review
      ? "learn"
      : "path";
  const words = search.review
    ? content.words.filter((w) =>
        account.reviews.some((r) => r.word_id === w.id && r.due_date <= hkDay()),
      )
    : content.words;
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle
        eyebrow={search.review ? "A LITTLE REFRESHER" : "VOCABULARY · TECHNOLOGY"}
        title={search.review ? "Words worth another look." : "Our digital world."}
        description={
          search.review
            ? "Bring yesterday’s words into today."
            : "12 useful words. Big ideas. A little more confidence."
        }
      />
      <div className="tab-row">
        {(search.review
          ? (["learn", "meaning", "blank", "spelling"] as const)
          : (["path", "learn", "meaning", "blank", "spelling"] as const)
        ).map((m) => (
          <button
            key={m}
            className={`tab-button ${mode === m ? "active" : ""}`}
            onClick={() => {
              play("tap");
              navigate({ search: (old) => ({ ...old, mode: m }) });
            }}
          >
            {
              {
                path: "My staircase",
                learn: "Learn words",
                meaning: "Meaning match",
                blank: "Fill the blank",
                spelling: "Spelling",
              }[m]
            }
          </button>
        ))}
      </div>
      {mode === "path" ? (
        <ClimbPanel account={account} />
      ) : words.length ? (
        <WordPractice
          key={`${mode}-${!!search.review}`}
          words={words}
          allWords={content.words}
          mode={mode}
          review={!!search.review}
        />
      ) : (
        <div className="panel">
          <CheckCircle2 size={32} />
          <h2 style={{ marginTop: 15 }}>All caught up.</h2>
          <p style={{ marginTop: 12 }}>
            No words are due for review yet. Learn a new set and we’ll bring words back at the right
            time.
          </p>
          <Link to="/learn" className="primary-button" style={{ marginTop: 20 }}>
            Explore the word set <ArrowRight size={17} />
          </Link>
        </div>
      )}
    </Shell>
  );
}
function WordPractice({
  words,
  allWords,
  mode,
  review,
}: {
  words: Word[];
  allWords: Word[];
  mode: "learn" | "meaning" | "blank" | "spelling";
  review: boolean;
}) {
  const [queue, setQueue] = useState(words);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [answers, setAnswers] = useState<{ wordId: string; answer: string }[]>([]);
  const [done, setDone] = useState(false);
  const [example, setExample] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const { data: account } = useSuspenseQuery(accountOptions());
  const query = useQueryClient();
  const navigate = Route.useNavigate();
  const complete = useServerFn(completeQuiz);
  const personalize = useServerFn(personalizedExample);
  const save = useMutation({
    mutationFn: complete,
    onSuccess: () => {
      play("complete");
      setBurst((b) => b + 1);
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  const ai = useMutation({ mutationFn: personalize, onSuccess: (r) => setExample(r.example) });
  const w = queue[index];
  if (!w) return null;
  function check(value: string) {
    if (feedback !== null) return;
    const ok = matchesAnswer(value, mode === "meaning" ? w!.meaning : w!.word);
    setFeedback(ok);
    play(ok ? "correct" : "wrong");
    if (ok) setBurst((b) => b + 1);
    setAnswers((old) => [...old, { wordId: w!.id, answer: value }]);
    if (!ok && index < words.length) setQueue((old) => [...old, w!]);
  }
  function next() {
    setFeedback(null);
    setAnswer("");
    setExample(null);
    if (index + 1 === queue.length) {
      setDone(true);
      save.mutate({ data: { answers, mode: mode === "learn" ? "meaning" : mode, review } });
    } else setIndex(index + 1);
  }
  if (done)
    return (
      <div className="word-stage panel round-done">
        <Celebration burst={burst} />
        {!review && save.data && (
          <Staircase userId={account.profile.id} position={climbPosition(account.steps)} compact />
        )}
        <CheckCircle2 size={38} className="text-primary" />
        <h2 style={{ marginTop: 18 }}>A little more confident.</h2>
        <p style={{ marginTop: 14 }}>
          {review
            ? "You finished the round."
            : "You finished the round and climbed one stone higher."}{" "}
          Mistakes are part of learning—we’ll bring those words back sooner.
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
            <button
              className="secondary-button"
              onClick={() =>
                save.mutate({
                  data: { answers, mode: mode === "learn" ? "meaning" : mode, review },
                })
              }
            >
              Retry saving progress
            </button>
          </>
        )}
        <div className="button-row">
          <Link to="/writing" className="primary-button">
            Try the writing studio <ArrowRight size={17} />
          </Link>
          <Link to="/dashboard" className="secondary-button">
            Back to today
          </Link>
        </div>
      </div>
    );
  const choices = [
    w,
    ...allWords.filter((x) => x.id !== w.id).slice(index % 7, (index % 7) + 2),
  ].sort((a, b) => a.meaning.localeCompare(b.meaning));
  const blank = w.example.replace(new RegExp(w.word, "gi"), "_____");
  return (
    <>
      <div className="word-stage">
        <div className="step-bar">
          <span style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>
        <div
          className={`word-card ${feedback === true ? "is-right" : feedback === false ? "is-wrong" : ""}`}
          key={index}
        >
          <Celebration burst={burst} />
          <span className="tiny-tag">
            {mode === "learn"
              ? "MEET YOUR NEXT WORD"
              : mode === "meaning"
                ? "CHOOSE THE MATCHING MEANING"
                : mode === "blank"
                  ? "FIND THE MISSING WORD"
                  : "SPELL THE WORD"}
          </span>
          {mode === "learn" || mode === "meaning" ? (
            <>
              <h2>{w.word}</h2>
              <span className="word-part">{w.part}</span>
            </>
          ) : (
            <h2 className="gloss">{w.gloss}</h2>
          )}
          {mode === "learn" ? (
            <>
              <p className="gloss" lang="zh-Hant">
                {w.gloss}
              </p>
              <p>{w.meaning}</p>
              <p className="example">“{example ?? w.example}”</p>
              <button
                className="secondary-button"
                onClick={() => ai.mutate({ data: { wordId: w.id } })}
                disabled={ai.isPending}
              >
                <Sparkles size={14} />
                {ai.isPending ? "Finding your example…" : "Make the example more like me"}
              </button>
              <ErrorNotice error={ai.error} />
              {ai.data && !ai.data.personalized && (
                <p style={{ fontSize: 10, marginTop: 10 }}>
                  Prepared example · personalized examples are unavailable right now.
                </p>
              )}
            </>
          ) : mode === "meaning" ? (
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
                        : answers[answers.length - 1]?.answer === c.meaning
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
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                check(answer);
              }}
            >
              {mode === "blank" ? (
                <p className="example">{blank}</p>
              ) : (
                <p style={{ marginTop: 15 }}>{w.meaning}</p>
              )}
              <div className="field">
                <label htmlFor="word-answer">Your answer</label>
                <input
                  id="word-answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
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
          {mode === "learn" ? (
            <button
              className="secondary-button"
              disabled={index === 0}
              onClick={() => {
                setIndex(index - 1);
                setExample(null);
              }}
            >
              <ArrowLeft size={15} />
              Previous
            </button>
          ) : (
            <span />
          )}
          <span>
            {index + 1} / {queue.length} {index >= words.length ? "· second chance" : ""}
          </span>
          {mode === "learn" ? (
            <button
              className="primary-button"
              onClick={() =>
                index === words.length - 1
                  ? navigate({ search: (old) => ({ ...old, mode: "meaning" }) })
                  : (setIndex(index + 1), setExample(null))
              }
            >
              {index === words.length - 1 ? "Try a quiz" : "Next word"}
              <ArrowRight size={15} />
            </button>
          ) : (
            <button className="primary-button" disabled={feedback === null} onClick={next}>
              {index + 1 === queue.length ? "Finish round" : "Next word"}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
      {mode === "learn" && (
        <div className="word-list">
          {words.map((word, i) => (
            <button
              key={word.id}
              onClick={() => {
                setIndex(i);
                setExample(null);
              }}
            >
              <b>{word.word}</b>
              <span lang="zh-Hant">{word.gloss}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
