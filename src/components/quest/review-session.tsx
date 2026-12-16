import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CheckCircle2, Ear, Lightbulb, RotateCcw, X } from "lucide-react";
import { accountOptions, type Word } from "@/lib/quest-queries";
import { completeSession } from "@/lib/quest.functions";
import { closeAnswer } from "@/lib/quest-rules";
import { PAIR_LABEL, pairKinds, pairQuestion } from "@/lib/wordPairs";
import { angelLine, guideFor, guideLine } from "@/lib/guides";
import { memoryOf } from "@/lib/memoryEngine";
import {
  SESSION,
  buildSession,
  dueWords,
  feedbackFor,
  gapSentence,
  isPair,
  countsForMemory,
  rightAnswer,
  withRevisit,
  type Item,
  type Mode,
} from "@/lib/sessionBuilder";
import { feedback as play } from "@/lib/feedback";
import { Celebration } from "./celebrate";
import { ErrorNotice } from "./shell";
import { MemoryStats } from "./memory-stats";
import { AngelCheer, Guide } from "./guide";
import { InfoTip } from "./info-tip";
import { Pronounce, SaySentence } from "./say";
import { EXTRA_LABEL, jumbleSentence } from "@/lib/lessonQuestions";
import { SpeakingPrompt, useSpeakingPause } from "./speaking";
import { speak } from "@/lib/feedback";
type Given = { wordId: string; mode: Mode; answer: string; hinted: boolean; ms: number };
const LABEL: Record<Mode, string> = {
  recognition: "CHOOSE THE MATCHING MEANING",
  recall: "TYPE THE WORD FROM MEMORY",
  use: "TYPE THE MISSING WORD",
  revisit: "ONE MORE LOOK · TAP THE MISSING WORD",
  ...EXTRA_LABEL,
  ...PAIR_LABEL,
};
/**
 * A short review session over words the learner has already uncovered: due words first,
 * moving from recognising a word to recalling it to using it in a sentence.
 */
export function ReviewSession({ words }: { words: Word[] }) {
  const { data: account } = useSuspenseQuery(accountOptions());
  const candidates = useMemo(
    () =>
      words.map((w) => ({
        id: w.id,
        memory: memoryOf(account.reviews.find((r) => r.word_id === w.id)),
        pairs: pairKinds(w),
      })),
    [words, account.reviews],
  );
  const [round, setRound] = useState<{ key: number; queue: Item[] } | null>(null);
  // The clock is read after the page loads, so the count is the learner's own "now".
  const [due, setDue] = useState<number | null>(null);
  useEffect(() => setDue(dueWords(candidates, Date.now()).length), [candidates]);
  const start = (extra: boolean) => {
    const queue = buildSession(candidates, Date.now(), { extra, enrich: true });
    if (queue.length) setRound({ key: Date.now(), queue });
  };
  if (round)
    return (
      <Round key={round.key} first={round.queue} words={words} onAgain={() => setRound(null)} />
    );
  const fresh = candidates.filter((c) => !c.memory).length;
  const ready = Math.min(SESSION.SIZE, (due ?? 0) + Math.min(fresh, SESSION.NEW_MAX));
  return (
    <div className="panel session-intro review-stage">
      {!words.length ? (
        <>
          <Lightbulb size={32} />
          <h2>Nothing to review yet.</h2>
          <p>Uncover your first words on the staircase.</p>
          <Link to="/learn" className="primary-button">
            Back to the staircase <ArrowRight size={17} />
          </Link>
        </>
      ) : due === null ? (
        <p role="status">Checking your words…</p>
      ) : ready ? (
        <>
          <Lightbulb size={32} />
          <h2>
            {ready} {ready === 1 ? "word is" : "words are"} ready.
          </h2>
          <p>
            About 2 minutes
            <InfoTip label="About review sessions">
              <span>
                One short session. Words come back just before they fade, and it ends when the bar
                is full.
              </span>
            </InfoTip>
          </p>
          <button className="primary-button" onClick={() => start(false)}>
            Start the session <ArrowRight size={17} />
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 size={32} />
          <h2>
            All caught up.
            <InfoTip label="About caught-up words">
              <span>
                No words are due right now. They come back when they are about to fade. You can
                still practise if you feel like it.
              </span>
            </InfoTip>
          </h2>
          <div className="button-row">
            <Link to="/learn" className="primary-button">
              Back to the staircase <ArrowRight size={17} />
            </Link>
            <button className="secondary-button" onClick={() => start(true)}>
              Practise anyway
            </button>
          </div>
        </>
      )}
      <MemoryStats words={words} reviews={account.reviews} />
    </div>
  );
}
function Round({ first, words, onAgain }: { first: Item[]; words: Word[]; onAgain: () => void }) {
  const { data: account } = useSuspenseQuery(accountOptions());
  const [queue, setQueue] = useState(first);
  const [at, setAt] = useState(0);
  const [typed, setTyped] = useState("");
  const [hinted, setHinted] = useState(false);
  const [retry, setRetry] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; lines: string[]; given: string } | null>(
    null,
  );
  const [answers, setAnswers] = useState<Given[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [burst, setBurst] = useState(0);
  const [streak, setStreak] = useState(0);
  const started = useRef(0);
  useEffect(() => {
    started.current = performance.now();
  }, [at]);
  const finish = useServerFn(completeSession);
  const query = useQueryClient();
  const speaking = useSpeakingPause();
  const save = useMutation({
    mutationFn: (list: Given[]) => finish({ data: { answers: list } }),
    onSuccess: () => {
      play("complete");
      setBurst((b) => b + 1);
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  // Keeps the question in view when it changes, and the feedback with its "Next" button in
  // view once an answer is checked, so nothing important sits below a phone's screen edge.
  const stage = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const answered = !!result;
  useEffect(() => {
    if (at === 0 && !answered) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = (answered ? controls : stage).current;
    if (!target) return;
    // A new question whose top has scrolled away is brought back to the top of the screen.
    const hidden = !answered && target.getBoundingClientRect().top < 0;
    target.scrollIntoView({
      block: hidden ? "start" : "nearest",
      behavior: calm ? "auto" : "smooth",
    });
  }, [at, answered]);
  const item = queue[at];
  const w = words.find((x) => x.id === item?.id);
  if (done) {
    const cheer = angelLine("review");
    const missed = [
      ...new Set(answers.filter((a) => countsForMemory(a.mode) && !isRight(a, words)).map((a) => a.wordId)),
    ]
      .map((id) => words.find((x) => x.id === id)?.word)
      .filter(Boolean);
    return (
      <div className="word-stage review-stage panel round-done lesson-enter">
        <Celebration burst={burst} />
        <AngelCheer title={cheer.title} line={cheer.line} />
        <p style={{ marginTop: 14 }}>
          {missed.length ? `Coming back sooner: ${missed.join(", ")}.` : "Every word held."}
        </p>
        {save.isPending ? (
          <p role="status">Saving your progress…</p>
        ) : save.data ? (
          <p className="success-notice">
            {save.data.correct} / {save.data.total} correct ·{" "}
            {save.data.xp ? `+${save.data.xp} XP saved` : "practice saved"}
          </p>
        ) : (
          <>
            <ErrorNotice error={save.error} />
            <button className="secondary-button" onClick={() => save.mutate(answers)}>
              Retry saving progress
            </button>
          </>
        )}
        <div className="button-row">
          <Link to="/learn" className="primary-button">
            Back to the staircase <ArrowRight size={17} />
          </Link>
          <button className="secondary-button" onClick={onAgain}>
            Review menu
          </button>
        </div>
        <MemoryStats words={words} reviews={account.reviews} />
      </div>
    );
  }
  if (!item || !w) return null;
  const mode = item.mode === "speak" && speaking.paused ? "listen" : item.mode;
  const isTyped = mode === "recall" || mode === "use" || mode === "dictation";
  // A closest-word or opposite question: the choices are plain words, not meanings.
  const pair = isPair(mode) ? pairQuestion(w, mode, words, at) : null;
  // A revisit shows a different sentence from the one the word was first asked with.
  const firstMode = queue.find((q) => q.id === w.id)?.mode;
  const sentence = gapSentence(w, mode === "revisit" && firstMode === "use");
  const tiles = mode === "order" ? jumbleSentence(w.example, at + w.id.length) : [];
  const others = words.filter((x) => x.id !== w.id);
  const choices = [
    w,
    ...Array.from({ length: SESSION.OPTIONS - 1 }, (_, n) => others[(at * 3 + n) % others.length]),
  ]
    .filter((c): c is Word => !!c)
    .filter((c, i, list) => list.indexOf(c) === i)
    .sort((a, b) =>
      mode === "recognition" ? a.meaning.localeCompare(b.meaning) : a.word.localeCompare(b.word),
    );
  function check(value: string) {
    if (result || !w || !item) return;
    const ok = rightAnswer(w, mode, value);
    if (!ok && isTyped && !retry) {
      // A slip or another fitting word earns a second try rather than a miss.
      const said = value.trim().toLowerCase();
      const fits =
        w.synonyms.some((s) => s.toLowerCase() === said) ||
        (mode === "use" && others.some((x) => x.word.toLowerCase() === said));
      if (closeAnswer(value, w.word) || fits) {
        setRetry(
          fits
            ? `“${value.trim()}” could work too. Here we are after the word that means: ${w.meaning}. Try once more.`
            : "So close. Check the spelling and try once more.",
        );
        setHinted(true);
        return;
      }
    }
    const ms = Math.round(performance.now() - started.current);
    setAnswers((old) => [...old, { wordId: w.id, mode, answer: value, hinted, ms }]);
    setResult({ ok, lines: feedbackFor(w, mode, ok, hinted, pair?.answer), given: value });
    setStreak(ok ? streak + 1 : 0);
    play(ok ? "correct" : "wrong");
    if (ok) setBurst((b) => b + 1);
    else setQueue((old) => withRevisit(old, at));
  }
  function next() {
    setResult(null);
    setRetry(null);
    setHinted(false);
    setTyped("");
    setChosen([]);
    if (at + 1 === queue.length) {
      setDone(true);
      save.mutate(answers);
    } else setAt(at + 1);
  }
  const guide = guideFor(mode === "revisit" ? "recognition" : mode);
  const moment = result
    ? result.ok
      ? "right"
      : pair
        ? "noted"
        : "wrong"
    : retry
      ? "retry"
      : hinted
        ? "hint"
        : "start";
  return (
    <div className="word-stage review-stage" data-mode={mode} ref={stage}>
      <div className="step-bar" role="progressbar" aria-label="Review progress" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={at}>
        <span style={{ width: `${(at / queue.length) * 100}%` }} />
      </div>
      <Guide id={guide} mood={moment} line={guideLine(guide, moment, at, streak)} />
      <div className={`word-card ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`} key={at}>
        <Celebration burst={burst} />
        <span className="tiny-tag">{LABEL[mode]}</span>
        {mode === "recognition" || pair ? (
          <>
            <h2>{w.word}</h2>
            <Pronounce word={w} />
            <span className="word-part">{w.part}</span>
          </>
        ) : mode === "listen" || mode === "dictation" ? (
          <div className="button-row listen-prompts">
            <button type="button" className="listen-prompt" onClick={() => speak(w.word)} disabled={!!result}>
              <Ear size={26} aria-hidden="true" /> Hear the word
            </button>
            <button type="button" className="secondary-button" onClick={() => speak(w.word, true)} disabled={!!result}>Slow</button>
          </div>
        ) : mode === "order" ? (
          <p>Use every tile once to build the sentence.</p>
        ) : mode === "speak" ? (
          <p>Speak naturally. You can retry if the microphone misses you.</p>
        ) : mode === "recall" ? (
          <>
            <h2 className="gloss" lang="zh-Hant">
              {w.gloss}
            </h2>
            <p style={{ marginTop: 15 }}>{w.meaning}</p>
          </>
        ) : (
          <>
            <SaySentence className="example" text={sentence} />
            <span className="word-part">{w.part}</span>
          </>
        )}
        {mode === "order" ? (
          <div className="sentence-builder">
            <div className="sentence-answer" aria-label="Your sentence">
              {!chosen.length && <span>Your sentence…</span>}
              {chosen.map((tile, position) => (
                <button key={`${tile}-${position}`} type="button" disabled={!!result} onClick={() => setChosen((old) => old.filter((_, i) => i !== position))}>{tiles[tile]}</button>
              ))}
            </div>
            <div className="word-bank sentence-tiles">
              {tiles.map((tile, tileIndex) => (
                <button key={`${tile}-${tileIndex}`} type="button" disabled={!!result || chosen.includes(tileIndex)} onClick={() => setChosen((old) => [...old, tileIndex])}>{tile}</button>
              ))}
            </div>
            {!result && <button className="primary-button" disabled={chosen.length !== tiles.length} onClick={() => check(chosen.map((tile) => tiles[tile]).join(" "))}>Check sentence</button>}
          </div>
        ) : mode === "speak" ? (
          <>
            <SpeakingPrompt text={w.word} onTranscript={check} onSkip={speaking.pause} pending={speaking.pending} />
            <ErrorNotice error={speaking.error} />
          </>
        ) : isTyped ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              check(typed);
            }}
          >
            {hinted && !retry && (
              <p className="spell-hint">
                {mode === "recall"
                  ? `${w.word.length} letters, starting with “${w.word[0]}”`
                  : mode === "dictation"
                    ? `${w.word.length} letters`
                    : `It means: ${w.meaning}`}
              </p>
            )}
            {retry && !result && (
              <p className="spell-hint" role="status">
                {retry}
              </p>
            )}
            <div className="field">
              <label htmlFor="session-answer">Your answer</label>
              <input
                id="session-answer"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={!!result}
                autoFocus
              />
            </div>
            {!result && (
              <div className="button-row">
                <button className="primary-button">Check answer</button>
                {!hinted && (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setHinted(true)}
                  >
                    Show a hint
                  </button>
                )}
              </div>
            )}
          </form>
        ) : pair ? (
          <div className="quiz-options pair-options">
            {pair.choices.map((text) => (
              <button
                key={text}
                disabled={!!result}
                className={
                  !result
                    ? ""
                    : text === pair.answer
                      ? "right"
                      : result.given === text
                        ? "wrong"
                        : ""
                }
                onClick={() => check(text)}
              >
                {text}
                {result && text === pair.answer && (
                  <Check size={18} className="mark" aria-hidden="true" />
                )}
                {result && text !== pair.answer && result.given === text && (
                  <X size={18} className="mark" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className={mode === "recognition" ? "quiz-options" : "word-bank"}>
            {choices.map((c, i) => {
              const text = mode === "recognition" ? c.meaning : c.word;
              return (
                <button
                  key={c.id}
                  disabled={!!result}
                  className={
                    !result ? "" : c.id === w.id ? "right" : result.given === text ? "wrong" : ""
                  }
                  onClick={() => check(text)}
                >
                  {mode === "recognition" && (
                    <span className="text-muted-foreground">{String.fromCharCode(65 + i)}. </span>
                  )}
                  {text}
                  {/* A tick or a cross, so the result never rests on colour alone. */}
                  {result && c.id === w.id && (
                    <Check size={18} className="mark" aria-hidden="true" />
                  )}
                  {result && c.id !== w.id && result.given === text && (
                    <X size={18} className="mark" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}
        {result && (
          <div role="status" className={`answer-feedback ${result.ok ? "" : "wrong"}`}>
            {result.ok ? (
              <CheckCircle2 size={20} aria-hidden="true" />
            ) : (
              <RotateCcw size={20} aria-hidden="true" />
            )}
            <div>
              {result.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="word-controls" ref={controls}>
        <span />
        <span>
          {at + 1} / {queue.length}
        </span>
        <button className="primary-button" disabled={!result} onClick={next}>
          {at + 1 === queue.length ? "Finish session" : "Next word"}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
function isRight(a: Given, words: Word[]) {
  const w = words.find((x) => x.id === a.wordId);
  return !!w && rightAnswer(w, a.mode, a.answer);
}
