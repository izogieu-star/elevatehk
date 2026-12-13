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
} as const;
export const GEMS = ["#3f9c8a", "#ef9f7c", "#9d8fe0"] as const;
export const BIRD = {
  body: "#f6ecd9",
  wing: "#3f8f7f",
  beak: "#f0a13c",
  band: "#ffffff",
  eye: "#1f2a2a",
} as const;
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
export const HARBOUR = {
  water: "#5aa6ba",
  hull: "#2c4a5e",
  deck: "#d8cbb3",
  cabin: "#f6ecd9",
  crane: "#e2a43b",
  steel: "#56646b",
  quay: "#aeb1ad",
  float: "#d9534a",
  containers: ["#3f8f7f", "#ef9f7c", "#9d8fe0", "#e8c468"],
} as const;
export const PARCEL = {
  crate: "#d9b98a",
  inside: "#3b3a36",
  done: "#c6a878",
  tape: "#f6ecd9",
  drone: "#2f3e46",
  rotor: "#9fb3bb",
  blocks: ["#3f9c8a", "#ef9f7c", "#9d8fe0"],
} as const;
