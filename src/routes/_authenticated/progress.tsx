import { createFileRoute } from "@tanstack/react-router";
import { gameTitle } from "@/game/registry";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Trophy, BookOpen, Flame, Sparkles, PenLine, Lock, ChevronDown } from "lucide-react";
import { accountOptions, statsOf } from "@/lib/quest-queries";
import { Shell, SectionTitle } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/_authenticated/progress")({
  head: () => pageHead("Your progress"),
  component: Progress,
});
function Progress() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const stats = statsOf(account);
  const badges = [
    {
      name: "Word explorer",
      description: "Get 12 words right",
      earned: stats.learnedWords >= 12,
      progress: `${Math.min(stats.learnedWords, 12)} of 12 words`,
      icon: BookOpen,
    },
    {
      name: "Finding your voice",
      description: "Finish one writing feedback round",
      earned: account.attempts.some((a) => a.status === "complete"),
      progress: account.attempts.some((a) => a.status === "complete") ? "Complete" : "Not yet",
      icon: PenLine,
    },
    {
      name: "Showing up",
      description: "Finish 3 learning activities this week",
      earned: stats.weeklyActivities >= 3,
      progress: `${Math.min(stats.weeklyActivities, 3)} of 3 this week`,
      icon: Trophy,
    },
  ];
  return (
    <Shell active="Progress" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle
        eyebrow="LOOK HOW FAR YOU’RE GOING"
        title="Every little step counts."
        description="Your own record: words, streaks and scores. Fancy a little competition? The league is one tap away."
      />
      <div className="progress-grid">
        <div className="panel">
          <Sparkles className="text-primary" />
          <div className="stat-big">{stats.xp}</div>
          <p>Total XP</p>
        </div>
        <div className="panel">
          <Flame className="text-gold-ink" />
          <div className="stat-big">{stats.streak}</div>
          <p>Day learning streak</p>
        </div>
        <div className="panel">
          <BookOpen className="text-primary" />
          <div className="stat-big">{stats.learnedWords}</div>
          <p>Words answered correctly</p>
        </div>
      </div>
      <div className="panel" style={{ marginTop: 24 }}>
        <h2>A few wins to collect.</h2>
        <p style={{ marginTop: 10 }}>Badges are earned from your saved learning activities.</p>
        <div className="badge-row">
          {badges.map(({ name, description, earned, progress, icon: Icon }) => (
            <div key={name} className={`badge ${earned ? "earned" : "locked"}`}>
              <span className="badge-art" aria-hidden="true">
                {earned ? <Icon size={34} /> : <Lock size={22} />}
              </span>
              <b>{name}</b>
              <p>{description}</p>
              <p className="badge-state">{earned ? "Earned" : progress}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="panel" style={{ marginTop: 24 }}>
        <h2>Your recent little challenges.</h2>
        {account.scores.length ? (
          <div style={{ marginTop: 20 }}>
            {account.scores.slice(0, 8).map((s) => (
              <p
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "10px 0",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <span>{gameTitle(s.game) ?? "A retired game"}</span>
                <b>{s.score} points</b>
              </p>
            ))}
          </div>
        ) : (
          <p style={{ marginTop: 15 }}>Your game scores will appear here after your first round.</p>
        )}
      </div>
      <details className="panel rules-card" style={{ marginTop: 24 }}>
        <summary>
          <span>
            <h2>How your rhythm works</h2>
            <p>What keeps your streak going, and where the XP comes from.</p>
          </span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <div className="rules-body">
          <p>
            A climbed or replayed stone, a review, or a finished mission (Star Weave, Scroll Mender)
            keeps your streak going; the word games alone don’t. Writing is an optional bonus and is
            never needed. Your streak-saver can protect one missed day each week. Daily and weekly
            boundaries follow Hong Kong time.
          </p>
          <ul>
            <li>
              <b>20 XP</b> a new stone climbed
            </li>
            <li>
              <b>10 XP</b> a replayed stone or a review
            </li>
            <li>
              <b>50 XP</b> bonus writing feedback
            </li>
            <li>
              <b>15 XP</b> a meaningful revision
            </li>
            <li>
              <b>5 XP</b> a game, up to 10 a day
            </li>
          </ul>
          <p>
            Replaying the same activity on the same day doesn’t duplicate rewards. Daily minutes are
            estimated from completed learning activities and mission games, not a stopwatch. A
            protected day is not counted as study time.
          </p>
        </div>
      </details>
    </Shell>
  );
}
