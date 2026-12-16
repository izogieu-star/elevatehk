// Badges, earned from saved activity only: the same records Progress already reads.
// Pure TypeScript so the whole set is testable; the Progress screen just draws it.
import { CHAPTERS, trackOf, type Track } from "@/lib/quest-path";
import { GAME_IDS } from "@/game/registry";
import type { Account } from "@/lib/quest-queries";
import { statsOf } from "@/lib/quest-queries";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Compass,
  Feather,
  Flame,
  Footprints,
  Landmark,
  Mountain,
  PenLine,
  Scroll,
  Sparkles,
  Sunrise,
  Trophy,
} from "lucide-react";

/** What one badge needs, and how far along this learner is. */
export type Badge = {
  id: string;
  name: string;
  description: string;
  earned: boolean;
  /** Short progress line while locked, e.g. "3 of 5 chapters". Empty when earned. */
  progress: string;
  icon: LucideIcon;
  /** True when the badge belongs to one track's chapters only. */
  track?: Track | undefined;
};

/** How many of a track's chapters the learner has fully climbed. */
function chaptersClimbed(account: Account, track: Track): number {
  const done = account.steps;
  return CHAPTERS.filter(
    (c) => c.track === track && c.steps.every((s) => done.includes(s.id)),
  ).length;
}

/** How many different games the learner has scored in at least once. */
function gamesPlayed(account: Account): number {
  return new Set(account.scores.map((s) => s.game)).size;
}

/** Milestones in a shared shape so the descriptions read consistently. */
function ladder(value: number, goals: readonly number[], unit: string): string {
  const next = goals.find((g) => value < g) ?? goals[goals.length - 1]!;
  return value >= next ? `${goals.length} of ${goals.length} ${unit}` : `${value} of ${next} ${unit}`;
}

const PATH_LENGTH_SECONDARY = CHAPTERS.filter((c) => c.track === "secondary").length;
const PATH_LENGTH_PRIMARY = CHAPTERS.filter((c) => c.track === "primary").length;

/** The whole badge wall for this learner, in the order Progress shows it.
 *  Badges for the other track's chapters are kept off the wall. */
export function badgesOf(account: Account): Badge[] {
  const track = trackOf(account.profile.track);
  const s = statsOf(account);
  const xp = s.xp;
  const streak = s.streak;
  const words = s.learnedWords;
  const weekly = s.weeklyActivities;
  const writingDone = account.attempts.some((a) => a.status === "complete");
  const steps = account.steps.length;
  const climbed: Record<Track, number> = {
    primary: chaptersClimbed(account, "primary"),
    secondary: chaptersClimbed(account, "secondary"),
  };
  const firstGame = gamesPlayed(account) > 0;

  const wall: Badge[] = [
    {
      id: "first-stone",
      name: "First stone",
      description: "Climb your first stone of the path",
      earned: steps >= 1,
      progress: steps >= 1 ? "" : "Climb one stone",
      icon: Footprints,
    },
    {
      id: "word-explorer",
      name: "Word explorer",
      description: "Get 12 words right",
      earned: words >= 12,
      progress: ladder(words, [12], "words"),
      icon: BookOpen,
    },
    {
      id: "showing-up",
      name: "Showing up",
      description: "Finish 3 learning activities this week",
      earned: weekly >= 3,
      progress: ladder(weekly, [3], "activities this week"),
      icon: Trophy,
    },
    {
      id: "kindled",
      name: "Kindled",
      description: "Keep a 3-day learning streak",
      earned: streak >= 3,
      progress: ladder(streak, [3], "days"),
      icon: Flame,
    },
    {
      id: "bright-mind",
      name: "Bright mind",
      description: "Reach 500 XP",
      earned: xp >= 500,
      progress: ladder(xp, [500], "XP"),
      icon: Sparkles,
    },
    {
      id: "game-on",
      name: "Game on",
      description: "Finish one round in the games hall",
      earned: firstGame,
      progress: firstGame ? "" : "Play any game",
      icon: Compass,
    },
    {
      id: "hall-regular",
      name: "Hall regular",
      description: "Try every game in the hall",
      earned: gamesPlayed(account) >= GAME_IDS.length,
      progress: ladder(gamesPlayed(account), [GAME_IDS.length], "games"),
      icon: Mountain,
    },
    {
      id: "storyteller",
      name: "Storyteller",
      description: "Finish one writing feedback round",
      earned: writingDone,
      progress: writingDone ? "" : "Not yet",
      icon: PenLine,
    },
    {
      id: "secondary-highlander",
      name: "Peak climber",
      description: "Climb every stone of a Secondary chapter",
      earned: climbed.secondary >= 1,
      progress: ladder(climbed.secondary, [1], "chapters"),
      icon: Mountain,
      track: "secondary",
    },
    {
      id: "primary-highlander",
      name: "Little climber",
      description: "Climb every stone of a Primary chapter",
      earned: climbed.primary >= 1,
      progress: ladder(climbed.primary, [1], "chapters"),
      icon: Sunrise,
      track: "primary",
    },
    {
      id: "secondary-master",
      name: "Sky master",
      description: "Climb every chapter of the Secondary path",
      earned: climbed.secondary >= PATH_LENGTH_SECONDARY,
      progress: ladder(climbed.secondary, [PATH_LENGTH_SECONDARY], "chapters"),
      icon: Landmark,
      track: "secondary",
    },
    {
      id: "primary-master",
      name: "Star master",
      description: "Climb every chapter of the Primary path",
      earned: climbed.primary >= PATH_LENGTH_PRIMARY,
      track: "primary",
      progress: ladder(climbed.primary, [PATH_LENGTH_PRIMARY], "chapters"),
      icon: Scroll,
    },
    {
      id: "feather",
      name: "Feather of flight",
      description: "Climb every chapter on both tracks",
      earned:
        climbed.primary >= PATH_LENGTH_PRIMARY && climbed.secondary >= PATH_LENGTH_SECONDARY,
      progress: `${climbed.primary + climbed.secondary} of ${
        PATH_LENGTH_PRIMARY + PATH_LENGTH_SECONDARY
      } chapters`,
      icon: Feather,
    },
  ];
  return wall.filter((b) => !b.track || b.track === track);
}
