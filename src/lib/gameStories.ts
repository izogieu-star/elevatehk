// Story frames for the games hall: who the learner helps, what the job is, how it ends.
// Pure data, so the rules stay testable (AGENTS.md). Shelved games get no story.
import type { GameId } from "@/game/registry";

/** The named cast the learner meets across the games. Names are easy to read aloud. */
export const CAST = ["Aat", "Pritty", "Kelechi"] as const;

export type Story = {
  hero: string;
  /** One line the intro card opens with: who needs help, and why. */
  intro: string;
  /** How the round ends, told as the story's outcome. */
  win: string;
  lose: string;
};

const STORIES = {
  runner: {
    hero: "Aat",
    intro: "Aat is racing the floating stones to gather word-gems for the academy lanterns.",
    win: "Aat tips the last gem into a lantern, and it glows.",
    lose: "Aat pockets what was gathered and waves: the stones will rise again.",
  },
  glide: {
    hero: "Pritty",
    intro: "A tired bird is sinking toward the clouds, and Pritty knows every word lifts a wing.",
    win: "Pritty cheers as the bird settles into its nest.",
    lose: "Pritty soothes the bird on a soft cloud. One more wind will carry it home.",
  },
  match: {
    hero: "Kelechi",
    intro: "A stone bridge hangs half-built, and Kelechi can only lay pairs that truly belong.",
    win: "Kelechi walks across the bridge you paired, all the way over.",
    lose: "Kelechi props up what was built and marks the spot for next time.",
  },
  weave: {
    hero: "Aat",
    intro: "The constellations have gone dark, and Aat weaves words to light them before dawn.",
    win: "The sky is lit, and Aat signs the pattern with one bright star.",
    lose: "Dawn came first, but Aat keeps the half-woven sky safe for another night.",
  },
  mend: {
    hero: "Kelechi",
    intro: "The academy scrolls are smudged, and Kelechi mends them one right word at a time.",
    win: "Kelechi stamps the last scroll: whole again, and ready to read.",
    lose: "The ink has dried, but Kelechi bookmarks the page to mend soon.",
  },
} satisfies Record<string, Story>;

/** The games that carry a story. Every open game must appear here exactly once. */
export const STORY_IDS = Object.keys(STORIES) as (keyof typeof STORIES)[];
export type StoryId = (typeof STORY_IDS)[number];

export function storyOf(game: GameId): Story {
  return STORIES[game as StoryId];
}
/** The closing story line for a finished round. */
export function storyEnding(game: GameId, won: boolean): string {
  const story = storyOf(game);
  return won ? story.win : story.lose;
}
