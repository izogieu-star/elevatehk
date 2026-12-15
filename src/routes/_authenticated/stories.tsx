import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Square, Volume2, X } from "lucide-react";
import { accountOptions, statsOf, storiesOptions, type Story } from "@/lib/quest-queries";
import { finishStory } from "@/lib/quest.functions";
import { STORY_PASS, glossKey } from "@/lib/phonics";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play, hush, speak } from "@/lib/feedback";
import { Celebration } from "@/components/quest/celebrate";
import { AngelCheer } from "@/components/quest/guide";
import { InfoTip } from "@/components/quest/info-tip";
import { SayButton } from "@/components/quest/say";
export const Route = createFileRoute("/_authenticated/stories")({
  validateSearch: z.object({ story: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storiesOptions()),
  head: () => pageHead("Short stories"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "Stories could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Story not found.</p>,
  component: Stories,
});
function Stories() {
  const { data: stories } = useSuspenseQuery(storiesOptions());
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const read = account.finished.filter((k) => k.startsWith("story:")).map((k) => k.slice(6));
  const story = stories.find((s) => s.id === search.story);
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      {story ? (
        <>
          <SectionTitle eyebrow={`STORY · LEVEL ${story.level}`} title={story.title} />
          <Link to="/stories" className="text-button game-back">
            <ArrowLeft size={14} />
            All stories
          </Link>
          <Reader key={story.id} story={story} />
        </>
      ) : (
        <>
          <div className="section-heading">
            <p className="eyebrow">SHORT STORIES</p>
            <h1>
              Read with me.
              <InfoTip label="About stories">
                <span>
                  Tap any word to hear it and see it in Chinese. Tap a speaker to hear a sentence,
                  then answer three questions.
                </span>
              </InfoTip>
            </h1>
          </div>
          <Link to="/learn" className="text-button game-back">
            <ArrowLeft size={14} />
            Back to the staircase
          </Link>
          <ul className="story-shelf">
            {stories.map((s) => (
              <li key={s.id}>
                <Link to="/stories" search={{ story: s.id }} className="story-book">
                  <span className="story-cover" aria-hidden="true">
                    {s.picture}
                  </span>
                  <span className="tiny-tag">LEVEL {s.level}</span>
                  <b>{s.title}</b>
                  <small lang="zh-Hant">{s.titleZh}</small>
                  <small>
                    {read.includes(s.id) ? (
                      <>
                        <Check size={14} /> Read · read again
                      </>
                    ) : (
                      "+20 XP"
                    )}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Shell>
  );
}
/** Splits a story into sentences, keeping closing quote marks with the sentence they end. */
function sentences(body: string) {
  return body.match(/[^.!?]+[.!?]+[”"’]?\s*/g)?.map((s) => s.trim()) ?? [body];
}
function Reader({ story }: { story: Story }) {
  const lines = sentences(story.body);
  const [picked, setPicked] = useState<{ word: string; gloss: string | null } | null>(null);
  const [reading, setReading] = useState(false);
  const [asking, setAsking] = useState(false);
  // Leaving the story stops the voice.
  useEffect(() => hush, []);
  if (asking) return <Questions story={story} onBack={() => setAsking(false)} />;
  return (
    <div className="story-page">
      <div className="story-tools">
        <button
          className="secondary-button"
          onClick={() => {
            if (reading) hush();
            else speak(story.body);
            setReading(!reading);
          }}
        >
          {reading ? <Square size={15} /> : <Volume2 size={16} />}
          {reading ? "Stop" : "Read to me"}
        </button>
        <p className="story-gloss" role="status">
          {picked ? (
            <>
              <b>{picked.word}</b>
              <span lang="zh-Hant">{picked.gloss ?? "—"}</span>
            </>
          ) : (
            "Tap a word"
          )}
        </p>
      </div>
      <article className="story-text">
        <span className="story-cover" aria-hidden="true">
          {story.picture}
        </span>
        {lines.map((line, n) => (
          <p key={n}>
            <SayButton text={line} label="Hear this sentence" />
            <span>
              {line.split(/\s+/).map((token, i) => {
                const key = glossKey(token);
                return key ? (
                  <button
                    key={i}
                    className={picked?.word === key ? "on" : ""}
                    onClick={() => {
                      speak(key);
                      setPicked({ word: key, gloss: story.glossary[key] ?? null });
                    }}
                  >
                    {token}
                  </button>
                ) : (
                  <span key={i}>{token}</span>
                );
              })}
            </span>
          </p>
        ))}
      </article>
      <div className="word-controls">
        <span />
        <span />
        <button
          className="primary-button"
          onClick={() => {
            hush();
            setAsking(true);
          }}
        >
          Questions <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
function Questions({ story, onBack }: { story: Story; onBack: () => void }) {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(0);
  const finish = useServerFn(finishStory);
  const query = useQueryClient();
  const save = useMutation({
    mutationFn: (list: number[]) => finish({ data: { story: story.id, answers: list } }),
    onSuccess: (r) => {
      if (r.passed) {
        play("complete");
        setBurst((b) => b + 1);
      }
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  const q = story.questions[at];
  const given = answers[at];
  const answered = given !== undefined;
  if (done || !q)
    return (
      <div className="word-stage panel round-done">
        <Celebration burst={burst} />
        {save.isPending ? (
          <p role="status">Saving your story…</p>
        ) : save.data ? (
          <>
            {save.data.passed ? (
              <AngelCheer title="Story finished!" line="Lovely reading." />
            ) : (
              <AngelCheer title="Read it once more." line={`${STORY_PASS} right finishes the story.`} />
            )}
            <p className="success-notice">
              {save.data.correct} / {story.questions.length} right
              {save.data.passed ? ` · +${save.data.xp} XP saved` : ""}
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
          {save.data && !save.data.passed && (
            <button className="primary-button" onClick={onBack}>
              Back to the story
            </button>
          )}
          <Link to="/stories" className={save.data?.passed ? "primary-button" : "secondary-button"}>
            All stories
          </Link>
        </div>
      </div>
    );
  const right = given === q.answer;
  return (
    <div className="word-stage">
      <div className="step-bar">
        <span style={{ width: `${(at / story.questions.length) * 100}%` }} />
      </div>
      <div className={`word-card ${answered ? (right ? "is-right" : "is-wrong") : ""}`} key={at}>
        <Celebration burst={burst} />
        <span className="tiny-tag">
          QUESTION {at + 1} OF {story.questions.length}
        </span>
        <p className="say-sentence story-question">
          <span>{q.q}</span>
          <SayButton text={q.q} label="Hear the question" />
        </p>
        <div className="quiz-options">
          {q.options.map((o, i) => (
            <button
              key={o}
              disabled={answered}
              className={!answered ? "" : i === q.answer ? "right" : given === i ? "wrong" : ""}
              onClick={() => {
                const ok = i === q.answer;
                play(ok ? "correct" : "wrong");
                if (ok) setBurst((b) => b + 1);
                setAnswers((old) => [...old, i]);
              }}
            >
              {o}
              {answered && i === q.answer && <Check size={18} className="mark" aria-hidden="true" />}
              {answered && !right && given === i && <X size={18} className="mark" aria-hidden="true" />}
            </button>
          ))}
        </div>
        {answered && (
          <div role="status" className={`answer-feedback ${right ? "" : "wrong"}`}>
            {right ? "That’s it!" : `Not this time. It is “${q.options[q.answer]}”.`}
          </div>
        )}
      </div>
      <div className="word-controls">
        <button className="text-button" onClick={onBack}>
          <ArrowLeft size={14} /> Story
        </button>
        <span>
          {at + 1} / {story.questions.length}
        </span>
        <button
          className="primary-button"
          disabled={!answered}
          onClick={() => {
            if (at + 1 === story.questions.length) {
              setDone(true);
              save.mutate(answers);
            } else setAt(at + 1);
          }}
        >
          {at + 1 === story.questions.length ? "Finish" : "Next"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
