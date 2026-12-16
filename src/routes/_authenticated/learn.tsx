import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
  Gem,
  X,
  PencilLine,
  Lock,
  Ear,
  BookOpenText,
} from "lucide-react";
import { accountOptions, contentOptions, statsOf, type Word } from "@/lib/quest-queries";
import { completeStep, personalizedExample, setChapter } from "@/lib/quest.functions";
import { matchesAnswer } from "@/lib/quest-rules";
import { memoryOf, strength } from "@/lib/memoryEngine";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play, speak } from "@/lib/feedback";
import { Pronounce, SaySentence } from "@/components/quest/say";
import {
  canPlay,
  chapterOf,
  chapterWords,
  climbPosition,
  foundWords,
  stepWords,
  chaptersOf,
  sectionOf,
  trackOf,
  PATH_LENGTH,
  type Chapter,
} from "@/lib/quest-path";
import { Celebration } from "@/components/quest/celebrate";
import { ClimbPanel } from "@/components/quest/climb";
import { Staircase } from "@/components/quest/staircase";
import MatchGame from "@/components/quest/games/match";
import { ReviewSession } from "@/components/quest/review-session";
import { MemoryStats } from "@/components/quest/memory-stats";
import { AngelCheer, Guide } from "@/components/quest/guide";
import { InfoTip } from "@/components/quest/info-tip";
import { angelLine, guideFor, guideLine } from "@/lib/guides";
import {
  PAIR_LABEL,
  pairFeedback,
  pairMatches,
  pairPlan,
  pairQuestion,
  type PairKind,
} from "@/lib/wordPairs";
import type { Account } from "@/lib/quest-queries";
import { pickDistractors } from "@/lib/distractors";
import { mulberry32 } from "@/game/sim/questions";
export const Route = createFileRoute("/_authenticated/learn")({
  validateSearch: z.object({ step: z.number().optional(), review: z.boolean().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentOptions()),
  head: () => pageHead("Learn new words"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "Lessons could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Lesson not found.</p>,
  component: Learn,
});
type Answer = { wordId: string; answer: string; pair?: PairKind };
/** One question of a round: a word, asked the round's usual way or as a pair question. */
type Ask = { w: Word; pair: PairKind | null };
type Saved = { correct: number; total: number; xp: number; first?: boolean; crowned?: string | null };
function Learn() {
  const { data: content } = useSuspenseQuery(contentOptions());
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const chapter = chapterOf(account.profile.chapter);
  const position = climbPosition(account.steps, chapter);
  // Only words already uncovered on a staircase are ever shown or used as choices.
  const track = trackOf(account.profile.track);
  const found = foundWords(content.words, account.steps, track);
  const index = (search.step ?? 0) - 1;
  const step = canPlay(index, position) ? chapter.steps[index] : undefined;
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      {search.review ? (
        <>
          <SectionTitle eyebrow="A LITTLE REFRESHER" title="Words worth another look." />
          <BackToStairs />
          <ReviewSession words={found} />
        </>
      ) : step ? (
        <>
          <SectionTitle
            eyebrow={`STONE ${index + 1} OF ${PATH_LENGTH} · ${chapter.title.toUpperCase()}`}
            title={step.title}
            description={step.detail}
          />
          <BackToStairs />
          <StepRunner
            key={step.id}
            index={index}
            chapter={chapter}
            words={content.words}
            pool={found}
          />
        </>
      ) : (
        <>
          <SectionTitle
            eyebrow={`VOCABULARY · ${chapter.topic.toUpperCase()}`}
            title={`${chapter.title}.`}
          />
          <ChapterPicker account={account} />
          <ClimbPanel key={chapter.id} account={account} />
          <WordCollection
            words={chapterWords(found, chapter)}
            hidden={chapter.size - chapterWords(found, chapter).length}
            all={found}
          />
          {track === "primary" && (
            <>
              <Link to="/sounds" className="bonus-quest">
                <span className="activity-icon yellow">
                  <Ear size={22} />
                </span>
                <span>
                  <span className="tiny-tag">LETTER SOUNDS</span>
                  <b>Say it. Blend it.</b>
                </span>
                <span className="reward">+20 XP</span>
              </Link>
              <Link to="/stories" className="bonus-quest">
                <span className="activity-icon peach">
                  <BookOpenText size={22} />
                </span>
                <span>
                  <span className="tiny-tag">SHORT STORIES</span>
                  <b>Read with me</b>
                </span>
                <span className="reward">+20 XP</span>
              </Link>
            </>
          )}
          {track === "secondary" && (
            <Link to="/writing" className="bonus-quest">
              <span className="activity-icon peach">
                <PencilLine size={22} />
              </span>
              <span>
                <span className="tiny-tag">BONUS QUEST · OPTIONAL</span>
                <b>Write a short email with your new words</b>
              </span>
              <span className="reward">+50 XP</span>
            </Link>
          )}
        </>
      )}
    </Shell>
  );
}
/** Each chapter is its own staircase. Switching keeps the progress on every one of them. */
function ChapterPicker({ account }: { account: Account }) {
  const change = useServerFn(setChapter);
  const query = useQueryClient();
  const swap = useMutation({
    mutationFn: change,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  const active = chapterOf(account.profile.chapter);
  return (
    <>
      <nav className="chapter-row" aria-label="Chapters">
        {chaptersOf(active.track).map((c, i) => {
          const at = climbPosition(account.steps, c);
          return (
            <button
              key={c.id}
              className={`chapter-chip ${c.id === active.id ? "active" : ""}`}
              aria-pressed={c.id === active.id}
              disabled={swap.isPending}
              onClick={() => {
                if (c.id === active.id) return;
                play("tap");
                swap.mutate({ data: { chapter: c.id } });
              }}
            >
              <span className="tiny-tag">SECTION {i + 1}</span>
              <b>{c.title}</b>
              <small>
                {at >= PATH_LENGTH
                  ? "Every stone climbed"
                  : at
                    ? `${at} of ${PATH_LENGTH} stones`
                    : "Not started"}
              </small>
            </button>
          );
        })}
      </nav>
      <ErrorNotice error={swap.error} />
    </>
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
function WordCollection({ words, hidden, all }: { words: Word[]; hidden: number; all: Word[] }) {
  const { data: account } = useSuspenseQuery(accountOptions());
  return (
    <section className="panel word-collection" aria-labelledby="collection-title">
      <div className="collection-head">
        <h2 id="collection-title">
          My word collection
          <InfoTip label="About my word collection">
            <span>
              Every word you uncover lands here. Tap a word to hear it, and play stones again to
              make it stronger.
            </span>
          </InfoTip>
        </h2>
        <MemoryStats words={all} reviews={account.reviews} />
      </div>
      {!words.length && <p>Your first stone hides three words.</p>}
      <ul>
        {words.map((w) => {
          const m = strength(memoryOf(account.reviews.find((r) => r.word_id === w.id)));
          return (
            <li key={w.id}>
              <button
                onClick={() => speak(w.word)}
                aria-label={`${w.word}, ${m.label}. Tap to hear it.`}
              >
                <b>
                  {w.picture && <span aria-hidden="true">{w.picture} </span>}
                  {w.word}
                </b>
                {w.say && <span className="say-it">{w.say}</span>}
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
function StepRunner({
  index,
  chapter,
  words,
  pool,
}: {
  index: number;
  chapter: Chapter;
  words: Word[];
  pool: Word[];
}) {
  const step = chapter.steps[index]!;
  const mine = stepWords(index, words, chapter);
  const finish = useServerFn(completeStep);
  const [checking, setChecking] = useState(false);
  const submit = (answers: Answer[]) => finish({ data: { step: step.id, answers } });
  if (step.kind === "match")
    return (
      <div className="game-board">
        <MatchGame
          words={mine}
          step={step.id}
          goal={step.goal ?? 10}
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
  const open = canPlay(next, climbPosition(account.steps, chapterOf(account.profile.chapter)));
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
      <Guide
        id="lyra"
        mood={open ? "right" : "start"}
        line={open ? "Say it aloud with me." : guideLine("lyra", "start", at)}
      />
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
          {w.picture && (
            <span className="word-picture" aria-hidden="true">
              {w.picture}
            </span>
          )}
          <h2>{w.word}</h2>
          <Pronounce word={w} />
          <span className="word-part">{w.part}</span>
          <p className="gloss" lang="zh-Hant">
            {w.gloss}
          </p>
          <p>{w.meaning}</p>
          <SaySentence className="example" text={example ?? w.example} />
          {w.collocations.length > 0 && (
            <p className="tile-row" aria-label="Often seen as">
              {w.collocations.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </p>
          )}
          <div className="button-row">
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
  // A stone of new words ends with each word's closest word or opposite.
  const first = useMemo<Ask[]>(
    () => [
      ...words.map((w) => ({ w, pair: null })),
      ...(mode === "meaning" ? pairPlan(words) : []),
    ],
    [words, mode],
  );
  const [queue, setQueue] = useState(first);
  const [streak, setStreak] = useState(0);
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
  const item = queue[at];
  const w = item?.w;
  if (!item || !w) return null;
  const pair = item.pair ? pairQuestion(w, item.pair, pool, at) : null;
  function check(value: string) {
    if (feedback !== null || !w || !item) return;
    const ok = item.pair
      ? pairMatches(w, item.pair, value)
      : matchesAnswer(value, mode === "meaning" ? w.meaning : w.word);
    setFeedback(ok);
    setStreak(ok ? streak + 1 : 0);
    play(ok ? "correct" : "wrong");
    if (ok) setBurst((b) => b + 1);
    setAnswers((old) => [
      ...old,
      { wordId: w.id, answer: value, ...(item.pair ? { pair: item.pair } : {}) },
    ]);
    if (!ok && at < first.length) setQueue((old) => [...old, item]);
  }
  function next() {
    setFeedback(null);
    setAnswer("");
    if (at + 1 === queue.length) {
      setDone(true);
      save.mutate(answers);
    } else setAt(at + 1);
  }
  if (done) {
    const section = sectionOf(chapterOf(account.profile.chapter));
    const grand = index === PATH_LENGTH - 1 && save.data?.first === true;
    const cheer = angelLine(
      grand ? "section" : save.data?.first === false ? "replay" : "stone",
      section,
    );
    const unitName = save.data?.crowned;
    return (
      <div className="word-stage panel round-done">
        <Celebration burst={burst} />
        {index !== undefined && save.data && (
          <Staircase
            userId={account.profile.id}
            chapter={chapterOf(account.profile.chapter).id}
            position={climbPosition(account.steps, chapterOf(account.profile.chapter))}
            compact
          />
        )}
        <AngelCheer
          title={unitName ? `Unit crowned: ${unitName}!` : cheer.title}
          line={unitName ? "Every stone in the unit is yours." : cheer.line}
          grand={grand}
        />
        {save.isPending ? (
          <p role="status">Saving your progress…</p>
        ) : save.data ? (
          <p className="success-notice">
            {save.data.correct} / {save.data.total} correct · +{save.data.xp} XP saved
            {unitName ? " · unit bonus included" : ""}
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
  }
  const guide = guideFor(item.pair ?? mode);
  const moment = feedback === null ? "start" : feedback ? "right" : "wrong";
  const rng = useMemo(() => mulberry32(at * 7919 + w.id.length * 131 + 17), [at, w.id]);
  const distractors = useMemo(
    () => pickDistractors(w, pool, rng, 2),
    [w, pool, rng],
  );
  const choices = [w, ...distractors]
    .filter((c, i, list) => list.indexOf(c) === i)
    .sort((a, b) => a.meaning.localeCompare(b.meaning));
  const blank = w.example.replace(new RegExp(w.word, "gi"), "_____");
  const given = answers[answers.length - 1]?.answer;
  return (
    <div className="word-stage">
      <div className="step-bar">
        <span style={{ width: `${(at / queue.length) * 100}%` }} />
      </div>
      <Guide id={guide} mood={moment} line={guideLine(guide, moment, at, streak)} />
      <div
        className={`word-card ${feedback === true ? "is-right" : feedback === false ? "is-wrong" : ""}`}
        key={at}
      >
        <Celebration burst={burst} />
        <span className="tiny-tag">
          {item.pair
            ? PAIR_LABEL[item.pair]
            : mode === "meaning"
              ? "CHOOSE THE MATCHING MEANING"
              : mode === "blank"
                ? "TAP THE MISSING WORD"
                : "SPELL THE WORD"}
        </span>
        {pair ? (
          <>
            <h2>{w.word}</h2>
            <Pronounce word={w} />
            <span className="word-part">{w.part}</span>
            <div className="quiz-options pair-options">
              {pair.choices.map((text) => (
                <button
                  key={text}
                  disabled={feedback !== null}
                  className={
                    feedback === null
                      ? ""
                      : text === pair.answer
                        ? "right"
                        : given === text
                          ? "wrong"
                          : ""
                  }
                  onClick={() => check(text)}
                >
                  {text}
                  {/* A tick or a cross, so the result never rests on colour alone. */}
                  {feedback !== null && text === pair.answer && (
                    <Check size={18} className="mark" aria-hidden="true" />
                  )}
                  {feedback === false && given === text && (
                    <X size={18} className="mark" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </>
        ) : mode === "meaning" ? (
          <>
            <h2>{w.word}</h2>
            <Pronounce word={w} />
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
            <SaySentence className="example" text={blank} />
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
            {pair && item.pair
              ? pairFeedback(w, item.pair, feedback, pair.answer)
              : feedback
                ? "That’s it! Nicely done."
                : `Not quite. The answer is “${mode === "meaning" ? w.meaning : w.word}”. We’ll try this word again.`}
            {!pair && w.usage_tip && <span>Tip: {w.usage_tip}</span>}
            {mode !== "meaning" && <Pronounce word={w} />}
          </div>
        )}
      </div>
      <div className="word-controls">
        <span />
        <span>
          {at + 1} / {queue.length} {at >= first.length ? "· second chance" : ""}
        </span>
        <button className="primary-button" disabled={feedback === null} onClick={next}>
          {at + 1 === queue.length ? "Finish round" : "Next word"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
