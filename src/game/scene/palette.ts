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
