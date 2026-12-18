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
    intro: "Race the floating stones to gather word-gems for the academy lanterns.",
    win: "The last gem drops into a lantern, and it glows.",
    lose: "Keep the gems you gathered: the stones will rise again.",
  },
  glide: {
    hero: "pritty",
    intro: "A tired bird is sinking toward the clouds. Every right word lifts a wing.",
    win: "The bird settles into its nest.",
    lose: "The bird rests on a soft cloud. One more wind will carry it home.",
  },
  match: {
    hero: "kelechi",
    intro: "A stone bridge hangs half-built. Lay pairs that truly belong.",
    win: "Your matched pairs complete the crossing.",
    lose: "Your matched pairs hold the bridge for next time.",
  },
  weave: {
    hero: "aat",
    intro: "The constellations have gone dark. Weave words to light them before dawn.",
    win: "The sky is lit with one more bright star.",
    lose: "Dawn came first. The half-woven sky waits for another night.",
  },
  mend: {
    hero: "kelechi",
    intro: "The academy scrolls are smudged. Mend them one right word at a time.",
    win: "The last scroll is whole again and ready to read.",
    lose: "The ink has dried. The bookmarked page waits for your next round.",
  },
  beacon: {
    hero: "pritty",
    intro: "Ships are waiting beyond the mist. Spell the words to light their way.",
    win: "The beam burns bright as the last ship glides safely home.",
    lose: "The harbour bell sounds. The lamp is ready for your next watch.",
  },
  bridge: {
    hero: "kelechi",
    intro: "A sentence bridge hangs unfinished. Order word-planks to fill every gap.",
    win: "Every sentence locks into place. The crossing is complete.",
    lose: "The finished planks hold. The next sentence will carry you further.",
  },
  cargo: {
    hero: "aat",
    intro: "The ferries are ready. Put every word-crate on the right deck.",
    win: "Nouns, verbs and adjectives are aboard. The ferries sail out.",
    lose: "The harbour closes for now. The labelled crates wait for next time.",
  },
  rhyme: {
    hero: "pritty",
    intro: "Listen to a word and choose its matching balloon.",
    win: "Every word found. The balloons brighten the sky.",
    lose: "The balloons are tethered safely, ready for another round.",
  },
  tide: {
    hero: "pritty",
    intro: "The tide carries letters past the window. Turn them into words before it turns.",
    win: "The reef glows with every word you caught.",
    lose: "The tide has gone out. It will bring new letters back.",
  },
  grab: {
    hero: "aat",
    intro: "The letters have tumbled out of order. Grab them and spell the word that fits.",
    win: "Every tile is back in its place.",
    lose: "Time is up. The tiles are waiting to be sorted again.",
  },
  scale: {
    hero: "kelechi",
    intro: "Some words say a little and some say a lot. Line them up from least to most.",
    win: "Every word sits exactly where it belongs on the scale.",
    lose: "The scale is still tipping. Another round will steady it.",
  },
  roots: {
    hero: "kelechi",
    intro: "Long words grow from short roots. Learn a root and you can read a whole family.",
    win: "The roots hold fast, and new words are growing from them.",
    lose: "The roots you found are planted. They will be here next time.",
  },
  twins: {
    hero: "pritty",
    intro: "Each word on the notepad has a twin in the list. Circle it quickly.",
    win: "The page is full of matched twins.",
    lose: "The page is half filled. Pick up the pen again soon.",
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
