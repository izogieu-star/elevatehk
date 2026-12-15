import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock3,
  Flame,
  Lightbulb,
  PencilLine,
  Sparkles,
  Target,
  Trophy,
  ChevronRight,
  Circle,
  CircleCheck,
  Users,
  ShieldCheck,
  Ear,
  BookOpenText,
} from "lucide-react";
import { ElevateMascot } from "./elevate-mascot";
import { useQuestSession } from "./session";
import { Shell } from "./shell";
import { ClimbPanel } from "./climb";
import type { Account } from "@/lib/quest-queries";
import { contentOptions, statsOf } from "@/lib/quest-queries";
import { useQuery } from "@tanstack/react-query";
import { chapterOf, climbPosition, foundWords, trackOf, wordsFound } from "@/lib/quest-path";
import { memoryOf } from "@/lib/memoryEngine";
import { dueWords } from "@/lib/sessionBuilder";
import { ReviewReminder } from "./reminder";
import { ScrollArt, WeaveArt } from "./mission-art";
import { InfoTip } from "./info-tip";
import { useEffect, useState } from "react";
export function Home({ account }: { account?: Account }) {
  const session = useQuestSession();
  const stats = statsOf(account);
  const goal = account?.profile.daily_goal ?? 15;
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const signed = !!account;
  // Which words are due depends on the time now, read once the page is on the learner's device.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  // Only words uncovered on a staircase can be reviewed, so only those are counted as due.
  const content = useQuery({ ...contentOptions(), enabled: !!account });
  const due =
    account && content.data && now !== null
      ? dueWords(
          foundWords(content.data.words, account.steps, trackOf(account.profile.track)).map((w) => ({
            id: w.id,
            memory: memoryOf(account.reviews.find((r) => r.word_id === w.id)),
          })),
          now,
        ).length
      : 0;
  const primary = trackOf(account?.profile.track) === "primary";
  const chapter = chapterOf(account?.profile.chapter);
  const found = wordsFound(climbPosition(account?.steps ?? [], chapter), chapter);
  const quests = [
    {
      label: "Climb or replay one stone",
      done: stats.todayKinds.some((k) => k === "vocabulary" || k === "review"),
    },
    { label: "Finish one sky mission", done: stats.todayKinds.includes("mission") },
    { label: "Play one word game", done: stats.todayKinds.includes("game") },
  ];
  if (!account && session.userId)
    return (
      <Shell signedIn>
        <div className="section-heading">
          <p className="eyebrow">YOUR NEXT CHAPTER</p>
          <h1>Good to have you back.</h1>
          <p>Your learning space is ready when you are.</p>
        </div>
        <Link to="/dashboard" className="primary-button">
          Open my learning space <ArrowRight size={17} />
        </Link>
      </Shell>
    );
  return (
    <Shell signedIn={signed} xp={stats.xp} streak={stats.streak}>
      <div className="home-heading">
        <div>
          <div className="eyebrow">YOUR NEXT CHAPTER</div>
          <h1>
            Small steps. <span>Big possibilities.</span>
          </h1>
        </div>
        <ElevateMascot className="greeting-mascot" />
      </div>
      {!signed && (
        <div className="preview-notice">
          <span>
            <span className="preview-dot" /> Your learning journey starts here. Create an account to
            make it yours.
          </span>
          <Link to="/auth">
            Let’s get started <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
      {account && <ReviewReminder account={account} due={due} />}
      <div className="home-columns">
        <div className="home-left">
          {account ? (
            <ClimbPanel key={chapter.id} account={account} />
          ) : (
            <section className="daily-quest">
              <ElevateMascot className="quest-mascot" />
              <div className="quest-copy">
                <span className="quest-label">
                  <Sparkles size={14} /> TODAY’S QUEST
                </span>
                <h2>
                  Your words.
                  <br />
                  Your world.
                </h2>
                <p>
                  Discover new vocabulary.
                  <br />
                  Put your ideas into words.
                </p>
                <div className="quest-meta">
                  <span>
                    <Clock3 size={14} /> About {goal} min
                  </span>
                  <span>
                    <Sparkles size={14} /> Up to 60 XP
                  </span>
                </div>
                <Link to="/learn" className="primary-button">
                  Start my quest <ArrowRight size={17} />
                </Link>
              </div>
              <span className="quest-number">
                01 <span>/ THE DIGITAL WORLD</span>
              </span>
            </section>
          )}
          <section className="learning-section">
            <div className="section-row">
              <h2>Made for your next step</h2>
              <Link to="/learn">
                Explore learning <ArrowRight size={14} />
              </Link>
            </div>
            <div className="lesson-grid">
              <Link to="/learn" className="lesson-card">
                <div className="card-top">
                  <span className="activity-icon teal">
                    <BookOpen size={23} />
                  </span>
                  <span className="tiny-tag">VOCABULARY</span>
                  <ArrowUpRight size={17} />
                </div>
                <h3>{chapter.title}</h3>
                <div className="lesson-bottom">
                  <span>
                    {found} of {chapter.size} found <span>·</span> 2 min a stone
                  </span>
                  <span className="reward">+20 XP</span>
                </div>
                <div className="card-progress">
                  <span style={{ width: `${(found / chapter.size) * 100}%` }} />
                </div>
              </Link>
              {primary ? (
                <>
                  <Link to="/sounds" className="lesson-card">
                    <div className="card-top">
                      <span className="activity-icon yellow">
                        <Ear size={23} />
                      </span>
                      <span className="tiny-tag">LETTER SOUNDS</span>
                      <ArrowUpRight size={17} />
                    </div>
                    <h3>Say it. Blend it.</h3>
                    <div className="lesson-bottom">
                      <span>10 questions</span>
                      <span className="reward">+20 XP</span>
                    </div>
                  </Link>
                  <Link to="/stories" className="lesson-card">
                    <div className="card-top">
                      <span className="activity-icon peach">
                        <BookOpenText size={23} />
                      </span>
                      <span className="tiny-tag">SHORT STORIES</span>
                      <ArrowUpRight size={17} />
                    </div>
                    <h3>Read with me</h3>
                    <div className="lesson-bottom">
                      <span>Tap a word to hear it</span>
                      <span className="reward">+20 XP</span>
                    </div>
                  </Link>
                </>
              ) : (
                <Link to="/writing" className="lesson-card">
                  <div className="card-top">
                    <span className="activity-icon peach">
                      <PencilLine size={23} />
                    </span>
                    <span className="tiny-tag">BONUS QUEST · OPTIONAL</span>
                    <ArrowUpRight size={17} />
                  </div>
                  <h3>A little less screen time</h3>
                  <div className="lesson-bottom">
                    <span>
                      HKDSE-style <span>·</span> 7 min
                    </span>
                    <span className="reward">+50 XP</span>
                  </div>
                </Link>
              )}
            </div>
          </section>
          <Link
            to="/learn"
            search={{ review: true }}
            className={`review-strip ${due ? "due" : ""}`}
          >
            <span className="review-icon">
              <Lightbulb size={23} />
            </span>
            <div>
              <h3>Review</h3>
              <p>
                {due ? `${due} ${due === 1 ? "word is" : "words are"} ready.` : "All caught up."}
              </p>
            </div>
            <span className="review-count">{due} words</span>
            <ChevronRight size={18} />
          </Link>
          <section className="games-section">
            <div className="section-row">
              <h2>A fresh little challenge</h2>
              <Link to="/games">
                All games <ArrowRight size={14} />
              </Link>
            </div>
            <div className="game-grid">
              <Link to="/games" search={{ game: "mend" }} className="mini-game">
                <ScrollArt />
                <div>
                  <span className="tiny-tag">FIX THE WRONG WORD.</span>
                  <h3>Scroll Mender</h3>
                  <p>
                    90 seconds <span>·</span> +5 XP
                  </p>
                </div>
                <span className="game-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
              <Link to="/games" search={{ game: "weave" }} className="mini-game number">
                <WeaveArt />
                <div>
                  <span className="tiny-tag">WEAVE LETTERS INTO WORDS.</span>
                  <h3>Star Weave</h3>
                  <p>
                    90 seconds <span>·</span> +5 XP
                  </p>
                </div>
                <span className="game-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            </div>
          </section>
          <div className="daily-note">
            <span className="note-icon">✦</span>
            <p>“You don’t have to be perfect to make progress.”</p>
            <span>YOUR DAILY REMINDER</span>
          </div>
        </div>
        <aside className="home-right">
          <section className="progress-card">
            <div className="section-row">
              <h3>
                Your daily rhythm
                <InfoTip label="About your daily rhythm">
                  <span>
                    The minutes you have spent learning today, against the goal you chose. A few
                    minutes a day is enough.
                  </span>
                </InfoTip>
              </h3>
              <Target size={19} />
            </div>
            <div
              className="goal-ring"
              style={
                {
                  "--goal-progress": `${Math.min(100, (stats.minutes / goal) * 100)}%`,
                } as React.CSSProperties
              }
            >
              <div>
                <b>
                  {stats.minutes}
                  <span> / {goal}</span>
                </b>
                <span>minutes today</span>
              </div>
            </div>
            {stats.minutes >= goal && <p>You reached your goal. Nicely done!</p>}
            <div className="goal-detail">
              <span>Daily goal</span>
              <Link to="/settings">
                {goal} minutes <PencilLine size={12} />
              </Link>
            </div>
          </section>
          <section className="streak-card">
            <div className="streak-top">
              <span className="flame-icon">
                <Flame size={24} />
              </span>
              <div>
                <b>
                  {stats.streak} day{stats.streak !== 1 ? "s" : ""}
                </b>
                <span>Your learning streak</span>
              </div>
              <span className="streak-spark">✦</span>
            </div>
            <div className="week-row">
              {days.map((d, i) => (
                <div key={i}>
                  <span>{d}</span>
                  <span
                    className={`day-circle ${stats.weekDays.some((date) => (new Date(`${date}T12:00:00+08:00`).getDay() + 6) % 7 === i) ? "done" : ""}`}
                  >
                    {stats.weekDays.some(
                      (date) => (new Date(`${date}T12:00:00+08:00`).getDay() + 6) % 7 === i,
                    ) ? (
                      <Check size={12} />
                    ) : (
                      <span />
                    )}
                  </span>
                </div>
              ))}
            </div>
            <div className="streak-saver">
              <ShieldCheck size={14} />
              {stats.protectedDay ? "Streak-saver used this week" : "1 streak-saver each week"}
              <InfoTip label="About the streak-saver">
                <span>
                  Miss a day and your streak-saver keeps the streak alive, once a week. It is used
                  for you; there is nothing to switch on.
                </span>
              </InfoTip>
            </div>
          </section>
          {signed && (
            <section className="progress-card quest-card" aria-labelledby="quests-title">
              <div className="section-row">
                <h3 id="quests-title">Today’s three little quests</h3>
                <Sparkles size={19} />
              </div>
              <ul>
                {quests.map((q) => (
                  <li key={q.label} className={q.done ? "done" : ""}>
                    {q.done ? <CircleCheck size={17} /> : <Circle size={17} />}
                    {q.label}
                    <span className="sr-only">{q.done ? " (done)" : " (not done yet)"}</span>
                  </li>
                ))}
              </ul>
              <Link to="/league" className="league-link">
                <Users size={14} /> {stats.weekXp} XP this week · See the league{" "}
                <ArrowRight size={12} />
              </Link>
            </section>
          )}
          <section className="challenge-card">
            <div className="challenge-top">
              <span className="activity-icon yellow">
                <Trophy size={22} />
              </span>
              <span className="tiny-tag">THIS WEEK’S CHALLENGE</span>
            </div>
            <h3>Show up for yourself.</h3>
            <p>
              Complete 3 learning activities.
              <br />
              Little wins add up.
            </p>
            <div className="challenge-progress">
              <span style={{ width: `${Math.min(100, (stats.weeklyActivities / 3) * 100)}%` }} />
            </div>
            <div className="challenge-bottom">
              <span>{Math.min(3, stats.weeklyActivities)} / 3 complete</span>
              <span>
                <Trophy size={13} /> Consistency badge
              </span>
            </div>
          </section>
          <div className="coach-note">
            <span>
              <Sparkles size={18} />
            </span>
            <div>
              <h4>A coach, not a shortcut.</h4>
              <p>AI helps you find a clearer voice. The ideas—and the words—stay yours.</p>
              <Link to="/privacy">
                How we keep learning safe <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
