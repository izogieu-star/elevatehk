// The games hall. A game is listed here only once it is playable: the Games page draws its cards from this list.
export const GAMES = [
  {
    id: "runner",
    title: "Word Gem Runner",
    mission: "Run the floating stones and steer into the gem whose word matches the meaning.",
    skills: ["Vocabulary", "Speed"],
    seconds: 60,
    kind: "word",
    track: "secondary",
  },
  {
    id: "glide",
    title: "Skyward Glide",
    mission: "Keep a tired bird above the clouds with the right words until it reaches its nest.",
    skills: ["Vocabulary", "Focus"],
    seconds: 60,
    kind: "word",
    track: "secondary",
  },
  {
    id: "match",
    title: "Word Match",
    mission: "Snap each word to its meaning and keep the combo alive before the stones fade.",
    skills: ["Vocabulary", "Speed", "Accuracy"],
    seconds: 60,
    kind: "word",
    track: "secondary",
  },
  {
    id: "rain",
    title: "Rain Garden",
    mission: "Solve the falling raindrops to bring the rooftop garden into bloom.",
    skills: ["Quick maths", "Speed"],
    seconds: 75,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "tram",
    title: "Tram Junction",
    mission: "Work the crossing gates so every tram gets through without a bump.",
    skills: ["Attention", "Timing"],
    seconds: 80,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "lantern",
    title: "Lantern Bridge",
    mission: "Hang the right lanterns to light the bridge for the parade.",
    skills: ["Colours", "Flexibility"],
    seconds: 75,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "weave",
    title: "Star Weave",
    mission: "Draw a line through the letters to weave words and light the constellations.",
    skills: ["Vocabulary", "Spelling"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "mend",
    title: "Scroll Mender",
    mission: "Find the word that doesn’t belong in each sentence and set the right one in its place.",
    skills: ["Reading", "Vocabulary"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "beacon",
    title: "Beacon Keeper",
    mission: "Hear and spell words to light the lighthouse and guide ships home.",
    skills: ["Listening", "Spelling"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "bridge",
    title: "Sentence Bridge",
    mission: "Put jumbled words in order and lay a sentence bridge across the gap.",
    skills: ["Reading", "Sentence building"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "cargo",
    title: "Cargo Sort",
    mission: "Load word-crates onto the right noun, verb or adjective ferry.",
    skills: ["Vocabulary", "Word classes"],
    seconds: 75,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "rhyme",
    title: "Rhyme Balloons",
    mission: "Listen and choose the exact word you hear to pop a balloon.",
    skills: ["Listening", "Phonics"],
    seconds: 75,
    kind: "mission",
    track: "primary",
  },
  {
    id: "tide",
    title: "Word Tide",
    mission: "Type as many words as you can that start with the letters the tide brings in.",
    skills: ["Vocabulary", "Spelling"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "grab",
    title: "Letter Grab",
    mission: "Unscramble the letter tiles to spell the word that fits the meaning.",
    skills: ["Vocabulary", "Spelling"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "scale",
    title: "Word Scale",
    mission: "Put three words in order, from the weakest to the strongest.",
    skills: ["Vocabulary", "Shades of meaning"],
    seconds: 90,
    kind: "mission",
    track: "secondary-only",
  },
  {
    id: "roots",
    title: "Root Finder",
    mission: "Learn what word roots mean, then use them to build whole words.",
    skills: ["Vocabulary", "Word building"],
    seconds: 90,
    kind: "mission",
    track: "secondary-only",
  },
  {
    id: "twins",
    title: "Twin Words",
    mission: "Circle the words that mean the same as the one on your notepad.",
    skills: ["Vocabulary", "Synonyms"],
    seconds: 90,
    kind: "mission",
    track: "secondary-only",
  },
] as const;
export type GameId = (typeof GAMES)[number]["id"];
/**
 * Games put away for now: the owner wants English-only games. They stay in GAMES so saved
 * scores and progress remain valid, but no screen offers them.
 */
export const SHELVED: readonly GameId[] = ["rain", "tram", "lantern"];
/** The games a learner can see and play. */
export const OPEN_GAMES = GAMES.filter((g) => !SHELVED.includes(g.id));
/**
 * A game's `track` says who sees it: "secondary" games are shared by both tracks, "primary"
 * games stay off Secondary, and "secondary-only" games stay off Primary.
 */
export const gamesForTrack = (track: "primary" | "secondary") =>
  OPEN_GAMES.filter(
    (g) => g.track === "secondary" || g.track === (track === "primary" ? "primary" : "secondary-only"),
  );
/** The games that score in hundreds per answer; the rest stay within 1,000 a round. */
const HIGH_SCORING: readonly GameId[] = ["tide", "grab", "scale", "roots", "twins"];
/** The highest score one round of a game can save. */
export const scoreCap = (id: GameId) => (HIGH_SCORING.includes(id) ? 20000 : 1000);
export const GAME_IDS = GAMES.map((g) => g.id) as [GameId, ...GameId[]];
export const MISSION_GAMES: readonly GameId[] = GAMES.filter((g) => g.kind === "mission").map(
  (g) => g.id,
);
export const gameTitle = (id: string) => GAMES.find((g) => g.id === id)?.title;
