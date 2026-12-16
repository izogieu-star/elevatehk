import { useCallback, useEffect } from "react";
import { ScrollText } from "lucide-react";
import { feedback } from "@/lib/feedback";
import {
  choose,
  createMend,
  MEND,
  nextKind,
  page,
  stepMend,
  tapWord,
  toFix,
  type WordView,
} from "@/game/sim/mend";
import { GLOSS } from "@/game/sim/mend-bank";
import {
  Intro,
  MissionLayout,
  useDebugHook,
  useKeys,
  useMission,
} from "@/components/quest/game-frame";
import { InfoTip } from "../info-tip";
const NUDGE = {
  meaning: "One word doesn’t make sense here.",
  lookalike: "One word only looks right.",
} as const;
/** Scroll Mender: each new sentence hides a wrongly used word; find it and choose its replacement. */
export default function MendGame({ start = 1 }: { start?: number }) {
  const m = useMission("mend", {
    create: (rng) => createMend(rng, start),
    advance: stepMend,
    result: (s) => ({
      over: s.outcome !== "mending",
      won: s.mended >= MEND.GOAL,
      score: s.score,
      stage: s.top,
      bestRun: s.difficulty.bestRun,
    }),
    view: (s) => ({
      seconds: Math.ceil(s?.left ?? MEND.DURATION),
      score: s?.score ?? 0,
      level: s?.level ?? start,
      mended: s?.mended ?? 0,
      fixes: s?.fixes ?? 0,
      title: s?.passage.title ?? "",
      topic: s?.passage.topic ?? "",
      page: s ? page(s) : [],
      review: (s?.swap ?? 0) > 0,
      toFix: s ? toFix(s) : 0,
      picked: s && s.pick !== null ? (s.lines[s.line]?.[s.pick]?.word ?? "") : "",
      cards: s?.cards ?? [],
      note: s?.note ? { kind: s.note.kind, text: s.note.text } : null,
      nudge: s && s.level <= 2 ? nextKind(s) : null,
    }),
    onEvent: (event, { celebrate }) => {
      if (event !== "mended") return;
      feedback("step");
      celebrate();
    },
  });
  const { act, sim, step, markReady, phase } = m;
  // This game is a page of text, not a 3D scene, so it keeps its own clock ticking.
  useEffect(() => {
    markReady();
    if (phase !== "playing") return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      step(Math.min(0.1, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, step, markReady]);
  const tap = useCallback(
    (i: number) => {
      const verdict = act((s, rng) => tapWord(s, i, rng));
      if (verdict) feedback(verdict === "spot" ? "click" : "wrong");
    },
    [act],
  );
  const pick = useCallback(
    (word: string) => {
      const verdict = act((s) => choose(s, word));
      if (verdict) feedback(verdict === "fix" ? "correct" : "wrong");
    },
    [act],
  );
  const solve = useCallback(() => {
    const s = sim.current;
    if (!s) return;
    const i = (s.lines[s.line] ?? []).findIndex(
      (t, at) => t.fix && !s.fixed.includes(`${s.line}-${at}`),
    );
    const right = s.lines[s.line]?.[i]?.fix?.right;
    if (i < 0 || !right) return;
    tap(i);
    pick(right);
  }, [sim, tap, pick]);
  useDebugHook(m.step, m.snapshot, solve);
  const { hud } = m;
  useKeys(phase === "playing", (code) => {
    const card = hud.cards[["Digit1", "Digit2"].indexOf(code)];
    if (!card) return false;
    pick(card);
    return true;
  });
  if (phase === "intro")
    return (
      <Intro
        icon={<ScrollText size={40} />}
        title="Scroll Mender"
        onStart={m.start}
        seconds={MEND.DURATION}
        game="mend"
      >
        <p>
          <b>Mission:</b> mend {MEND.GOAL} scrolls before the ink dries.{" "}
          <InfoTip label="How to play Scroll Mender">
            <b>How to play</b>
            <span>
              Each new sentence hides a word that doesn’t belong. Tap it, then tap the word that
              should be there. Right answers win back time; tapping a word that was fine costs{" "}
              {MEND.WORD_SLIP} seconds. Mend a scroll cleanly and the next one is harder.
            </span>
          </InfoTip>
        </p>
      </Intro>
    );
  const current = hud.page.length - 1;
  return (
    <div className="mission-mend">
      <MissionLayout
        m={m}
        game="mend"
        status={`Level ${hud.level} · ${hud.seconds}s left · Score ${hud.score}`}
        meters={[
          { label: "Time left", value: (hud.seconds / MEND.DURATION) * 100 },
          {
            label: `Scrolls mended ${hud.mended}${hud.mended < MEND.GOAL ? ` of ${MEND.GOAL}` : ""}`,
            value: (hud.mended / MEND.GOAL) * 100,
            tone: "lift",
          },
        ]}
        prompt={
          <div className="mend-tray">
            {hud.review ? (
              <p className="mend-count done">Scroll mended</p>
            ) : hud.cards.length ? (
              <div className="mend-cards" role="group" aria-label={`Replace “${hud.picked}” with`}>
                {hud.cards.map((word, i) => (
                  <div className="mend-card" key={word}>
                    <button onClick={() => pick(word)}>
                      <span aria-hidden="true">{i + 1}</span>
                      {word}
                    </button>
                    <InfoTip label={`Meaning of ${word}`}>
                      <b>{word}</b>
                      <span>{GLOSS[word] ?? "No note for this word yet."}</span>
                    </InfoTip>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mend-count">
                Words to fix: <b>{hud.toFix}</b>
                {hud.nudge && <small>{NUDGE[hud.nudge]}</small>}
              </p>
            )}
            <p className={`mend-note ${hud.note?.kind ?? ""}`} aria-live="polite">
              {hud.note?.text ?? ""}
            </p>
          </div>
        }
        scene={
          <div className="mend-desk">
            <article className={`mend-page ${hud.review ? "review" : ""}`} aria-label={hud.title}>
              <header>
                <span className="tiny-tag">{hud.topic.toUpperCase()}</span>
                <h3>{hud.title}</h3>
              </header>
              {hud.page.map((line, at) =>
                at === current && !hud.review && m.phase === "playing" ? (
                  <p className="now" key={`${hud.title}-${at}`}>
                    {line.map((t, i) => (
                      <span key={i}>
                        {t.pre}
                        {t.state === "mended" ? (
                          <u>{t.word}</u>
                        ) : (
                          <button
                            className={`mend-word ${t.state}`}
                            aria-pressed={t.state === "picked"}
                            onClick={() => tap(i)}
                          >
                            {t.word}
                          </button>
                        )}
                        {t.post}{" "}
                      </span>
                    ))}
                  </p>
                ) : (
                  <p key={`${hud.title}-${at}`}>{line.map(plain)}</p>
                ),
              )}
              {hud.review && <span className="mend-stamp">Mended</span>}
            </article>
          </div>
        }
        loading="Unrolling the scroll…"
        ending={
          m.final?.won
            ? {
                title: "The scrolls are whole again.",
                note: `${hud.mended} scrolls · ${hud.fixes} words mended.`,
              }
            : {
                title: "The ink has dried.",
                note: `${hud.mended} of ${MEND.GOAL} scrolls · ${hud.fixes} words mended.`,
              }
        }
      />
    </div>
  );
}
function plain(t: WordView, i: number) {
  return (
    <span key={i}>
      {t.pre}
      {t.state === "mended" ? <u>{t.word}</u> : t.word}
      {t.post}{" "}
    </span>
  );
}
