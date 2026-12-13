// Colour twins: each ink is always drawn with its own pattern, in 3D and in the page.
import type { PatternName } from "@/game/sim/chameleon";
import { COLOURS } from "@/game/sim/chameleon";
import { INKS, RIVER } from "./palette";
type Ctx = CanvasRenderingContext2D;
/** Fill a square with a pattern in one ink on a pale ground. `unit` scales the motif. */
export function drawPattern(c: Ctx, pattern: PatternName, ink: string, size: number, unit = 1) {
  c.fillStyle = RIVER.plate;
  c.fillRect(0, 0, size, size);
  c.fillStyle = ink;
  c.strokeStyle = ink;
  if (pattern === "stripes") {
    c.lineWidth = 11 * unit;
    for (let x = -size; x < size * 2; x += 26 * unit) {
      c.beginPath();
      c.moveTo(x, size);
      c.lineTo(x + size, 0);
      c.stroke();
    }
  } else if (pattern === "dots") {
    const gap = 26 * unit;
    for (let row = 0, y = gap / 2; y < size + gap; y += gap, row++)
      for (let x = row % 2 ? gap : gap / 2; x < size + gap; x += gap) {
        c.beginPath();
        c.arc(x, y, 7.5 * unit, 0, Math.PI * 2);
        c.fill();
      }
  } else if (pattern === "zigzag") {
    c.lineWidth = 7 * unit;
    c.lineJoin = "miter";
    const w = 16 * unit;
    for (let y = 10 * unit; y < size + 20 * unit; y += 26 * unit) {
      c.beginPath();
      for (let x = -w, up = true; x < size + w; x += w, up = !up)
        c.lineTo(x, y + (up ? -7 * unit : 7 * unit));
      c.stroke();
    }
  } else {
    const q = 20 * unit;
    for (let y = 0, row = 0; y < size; y += q, row++)
      for (let x = row % 2 ? q : 0; x < size; x += q * 2) c.fillRect(x, y, q, q);
  }
}
const urls = new Map<number, string>();
/** A small pattern swatch for the page, drawn with the same code as the pads. Browser only. */
export function patternUrl(colour: number) {
  let url = urls.get(colour);
  const twin = COLOURS[colour];
  const ink = INKS[colour];
  if (!url && twin && ink) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d");
    if (c) drawPattern(c, twin.pattern, ink, 64, 0.62);
    urls.set(colour, (url = canvas.toDataURL()));
  }
  return url ?? "";
}
