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
] as const;
export type GameId = (typeof GAMES)[number]["id"];
/**
 * Games put away for now: the owner wants English-only games. They stay in GAMES so saved
 * scores and progress remain valid, but no screen offers them.
 */
export const SHELVED: readonly GameId[] = ["rain", "tram", "lantern"];
/** The games a learner can see and play. */
export const OPEN_GAMES = GAMES.filter((g) => !SHELVED.includes(g.id));
/** Shared English games remain on both tracks; Primary-only games stay off Secondary. */
export const gamesForTrack = (track: "primary" | "secondary") =>
  OPEN_GAMES.filter((g) => g.track !== "primary" || track === "primary");
export const GAME_IDS = GAMES.map((g) => g.id) as [GameId, ...GameId[]];
export const MISSION_GAMES: readonly GameId[] = GAMES.filter((g) => g.kind === "mission").map(
  (g) => g.id,
);
export const gameTitle = (id: string) => GAMES.find((g) => g.id === id)?.title;
