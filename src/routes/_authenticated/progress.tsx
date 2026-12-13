import { createFileRoute } from "@tanstack/react-router";
import { gameTitle } from "@/game/registry";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Trophy, BookOpen, Flame, Sparkles, PenLine } from "lucide-react";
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
          {[
            {
              name: "Word explorer",
              description: "Get 12 words right",
              earned: stats.learnedWords >= 12,
              icon: BookOpen,
            },
            {
              name: "Finding your voice",
              description: "Finish one writing feedback round",
              earned: account.attempts.some((a) => a.status === "complete"),
              icon: PenLine,
            },
            {
              name: "Showing up",
              description: "Finish 3 learning activities this week",
              earned: stats.weeklyActivities >= 3,
              icon: Trophy,
            },
          ].map(({ name, description, earned, icon: Icon }) => (
            <div key={name} className={`badge ${earned ? "earned" : ""}`}>
              <Icon size={34} />
              <b>{name}</b>
              <p>{description}</p>
              <p>{earned ? "Earned" : "A little goal ahead"}</p>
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
                <span>
                  {gameTitle(s.game) ?? (s.game === "memory" ? "Memory Grid" : "Number Span")}
                </span>
                <b>{s.score} points</b>
              </p>
            ))}
          </div>
        ) : (
          <p style={{ marginTop: 15 }}>Your game scores will appear here after your first round.</p>
        )}
      </div>
      <div className="panel" style={{ marginTop: 24 }}>
        <h2>How your rhythm works</h2>
        <p style={{ marginTop: 15, fontSize: 12 }}>
          A climbed or replayed stone, a review, or a finished sky mission (Rain Garden, Tram
          Junction, Lantern Bridge) keeps your streak going; the word games alone don’t. Writing is
          an optional bonus and is never needed. Your streak-saver can protect one missed day each
          week. Daily and weekly boundaries follow Hong Kong time. New stone: 20 XP · Replayed stone
          or review: 10 XP · Bonus writing feedback: 50 XP · Meaningful revision: 15 XP · Games: 5
          XP each, up to 10 a day. Replaying the same activity on the same day doesn’t duplicate
          rewards.
        </p>
        <p style={{ marginTop: 10, fontSize: 12 }}>
          Daily minutes are estimated from completed learning activities and mission games, not a
          stopwatch. A protected day is not counted as study time.
        </p>
      </div>
    </Shell>
  );
}
