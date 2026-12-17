// three.js materials cannot read CSS tokens, so the 3D palette mirrors src/styles.css here.
export const SKY = {
  fog: "#dcebef",
  light: "#fff6e2",
  ground: "#dfe6e2",
  sun: "#fff1c9",
} as const;
export const STONE = {
  rock: "#b7ae9c",
  locked: "#c2c4c8",
  tread: "#e6dfd0",
  done: "#e8c468",
  current: "#3f8f7f",
  moss: "#86a892",
  wrong: "#b8574f",
} as const;
/** Staircase-only lighting layers: warm rim from the west, cool sea fill and mist bands. */
export const CLIMB = {
  rim: "#ffe4ad",
  fill: "#9cc8c0",
  mist: "#f2f9fd",
} as const;
export const GEMS = ["#3f9c8a", "#ef9f7c", "#9d8fe0"] as const;
export const BIRD = {
  body: "#f6ecd9",
  wing: "#3f8f7f",
  beak: "#f0a13c",
  band: "#ffffff",
  eye: "#1f2a2a",
} as const;
/** The learner figure's head. */
export const FIGURE = { skin: "#e9b58c", hair: "#3a2a22", eye: "#1f2a2a", cheek: "#e58f78" } as const;
export const INK = "#22403a";
/** Chameleon Crossing inks, in the same order as COLOURS in the rules; each has a pattern twin. */
export const INKS = ["#c8372d", "#2a62c9", "#2f8a4a", "#7a3fb0"] as const;
export const RIVER = {
  water: "#6fb3c4",
  leaf: "#3e7d4f",
  plate: "#fbf6e9",
  bank: "#86a892",
  reed: "#5f9478",
  skin: "#7fb069",
} as const;
export const GARDEN = {
  roof: "#cfc6b4",
  soil: "#7a6450",
  stem: "#4f8a5b",
  petals: ["#ef9f7c", "#e8c468", "#9d8fe0", "#f08fa8", "#ffffff"],
  heart: "#f0a13c",
  pot: "#c9744f",
  cracked: "#8d6b5c",
  drop: "#5aa9d6",
  golden: "#f2c14e",
  /** Soft ground shadows and the far city behind the roof, nearest layer first. */
  shade: "#1c1512",
  splash: "#eef8ff",
  spray: "#a9dcf5",
  towers: ["#a3cbdb", "#c2deea"],
  hill: "#b5d8c6",
} as const;
export const JUNCTION = {
  island: "#a9c3a4",
  road: "#d8cbb3",
  rail: "#56646b",
  post: "#2f3e46",
  arm: "#f6ecd9",
  band: "#c8372d",
  trams: ["#3f8f7f", "#c8553d", "#3d6fb0", "#8a5fb5", "#d49a2a"],
  cream: "#f6ecd9",
  glass: "#22403a",
} as const;
export const BRIDGE = {
  deck: "#9a6b4b",
  post: "#6f4a33",
  rope: "#4b3a2f",
  paper: "#fbf6e9",
  cap: "#2f3e46",
  glow: "#ffd98a",
} as const;
export const TABLET = {
  stone: "#b7ae9c",
  face: "#fbf6e9",
  picked: "#d7efe9",
  right: "#f3d98a",
  wrong: "#f4d3cc",
  edge: "#3f8f7f",
} as const;
/** Star Weave: the line drawn between letters and the stars each word lights. */
export const THREAD = {
  line: "#b8862b",
  dim: "#ffffff",
  lit: "#f2c14e",
} as const;
