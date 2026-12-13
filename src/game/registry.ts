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
    id: "crane",
    title: "Cargo Crane",
    mission: "Load every container before the tide takes the ship.",
    skills: ["Quick maths", "Speed", "Accuracy"],
    seconds: 75,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "packing",
    title: "Parcel Packing",
    mission: "Pack the drone’s crate so it can lift off.",
    skills: ["Spatial reasoning", "Mental rotation"],
    seconds: 90,
    kind: "mission",
    track: "secondary",
  },
  {
    id: "chameleon",
    title: "Chameleon Crossing",
    mission: "Get the chameleon across the river.",
    skills: ["Colours", "Attention", "Flexibility"],
    seconds: 75,
    kind: "mission",
    track: "secondary",
  },
] as const;
export type GameId = (typeof GAMES)[number]["id"];
export const GAME_IDS = GAMES.map((g) => g.id) as [GameId, ...GameId[]];
export const MISSION_GAMES: readonly GameId[] = GAMES.filter((g) => g.kind === "mission").map(
  (g) => g.id,
);
export const gameTitle = (id: string) => GAMES.find((g) => g.id === id)?.title;
