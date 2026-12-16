// Story frames for the games hall: who the learner helps, what the job is, how it ends.
// Pure data, so the rules stay testable. Shelved games get no story.
import type { GameId } from "@/game/registry";

export const CAST = ["aat", "pritty", "kelechi"] as const;
export type CastId = (typeof CAST)[number];
export const CAST_META: Record<CastId, { name: string; role: string; about: string }> = {
  aat: {
    name: "Aat",
    role: "Bold Pathfinder",
    about: "Inventive and daring, Aat acts first and learns at full speed.",
  },
  pritty: {
    name: "Pritty",
    role: "Gentle Navigator",
    about: "Observant and kind, Pritty notices small wins and steady effort.",
  },
  kelechi: {
    name: "Kelechi",
    role: "Patient Builder",
    about: "Precise and quietly funny, Kelechi loves sturdy bridges and well-built sentences.",
  },
};
export type Story = { hero: CastId; intro: string; win: string; lose: string };

const STORIES = {
  runner: {
    hero: "aat",
    intro: "Aat is racing the floating stones to gather word-gems for the academy lanterns.",
    win: "Aat tips the last gem into a lantern, and it glows.",
    lose: "Aat pockets what was gathered and waves: the stones will rise again.",
  },
  glide: {
    hero: "pritty",
    intro: "A tired bird is sinking toward the clouds, and Pritty knows every word lifts a wing.",
    win: "Pritty cheers as the bird settles into its nest.",
    lose: "Pritty soothes the bird on a soft cloud. One more wind will carry it home.",
  },
  match: {
    hero: "kelechi",
    intro: "A stone bridge hangs half-built, and Kelechi can only lay pairs that truly belong.",
    win: "Kelechi walks across the bridge you paired, all the way over.",
    lose: "Kelechi props up what was built and marks the spot for next time.",
  },
  weave: {
    hero: "aat",
    intro: "The constellations have gone dark, and Aat weaves words to light them before dawn.",
    win: "The sky is lit, and Aat signs the pattern with one bright star.",
    lose: "Dawn came first, but Aat keeps the half-woven sky safe for another night.",
  },
  mend: {
    hero: "kelechi",
    intro: "The academy scrolls are smudged, and Kelechi mends them one right word at a time.",
    win: "Kelechi stamps the last scroll: whole again, and ready to read.",
    lose: "The ink has dried, but Kelechi bookmarks the page to mend soon.",
  },
  beacon: {
    hero: "pritty",
    intro: "Ships are waiting beyond the mist, and Pritty needs your spellings to light their way.",
    win: "The beam burns bright as the last ship glides safely home.",
    lose: "The harbour bell sounds. Pritty keeps the lamp ready for your next watch.",
  },
  bridge: {
    hero: "kelechi",
    intro: "A sentence bridge hangs unfinished, and Kelechi has word-planks for every gap.",
    win: "Every sentence locks into place, and Kelechi strides across.",
    lose: "Kelechi braces the finished planks. The next sentence will carry you further.",
  },
  cargo: {
    hero: "aat",
    intro: "The ferries are ready, and Aat needs every word-crate on the right deck.",
    win: "Nouns, verbs and adjectives are aboard. Aat waves the ferries out.",
    lose: "The harbour closes for now, but Aat has labelled the crates for next time.",
  },
  rhyme: {
    hero: "pritty",
    intro: "Sound-balloons are drifting away, and Pritty needs matching sounds to lift the sky-boat.",
    win: "The matching balloons lift Pritty’s sky-boat into a bright ribbon of sound.",
    lose: "The balloons are tethered safely. Pritty hums the sounds for another flight.",
  },
} satisfies Record<string, Story>;

export const STORY_IDS = Object.keys(STORIES) as (keyof typeof STORIES)[];
export type StoryId = (typeof STORY_IDS)[number];
export function storyOf(game: GameId): Story {
  return STORIES[game as StoryId];
}
export function storyEnding(game: GameId, won: boolean): string {
  const story = storyOf(game);
  return won ? story.win : story.lose;
}
