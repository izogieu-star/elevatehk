// Small helpers shared by the mission scenes: textures that redraw when their text changes,
// a camera that keeps the play area in view on narrow screens, and key-framed motion.
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { INK } from "./palette";
import { useDisposable } from "./shared";

type Ctx = CanvasRenderingContext2D;
/** A canvas texture that is repainted only when `key` changes. */
export function useLiveCanvas(width: number, height: number) {
  const made = useDisposable(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture, dispose: () => texture.dispose() };
  });
  const shown = useRef<string | null>(null);
  return {
    texture: made.texture,
    paint(key: string, draw: (c: Ctx, w: number, h: number) => void) {
      if (key === shown.current) return;
      shown.current = key;
      const c = made.canvas.getContext("2d");
      if (!c) return;
      c.clearRect(0, 0, width, height);
      draw(c, width, height);
      made.texture.needsUpdate = true;
    },
  };
}
export function drawLabel(
  c: Ctx,
  text: string,
  w: number,
  h: number,
  fill = "rgba(255,255,255,0.97)",
) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(5, 5, w - 10, h - 10, h * 0.36);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.stroke();
  let size = h * 0.56;
  do {
    c.font = `800 ${size}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
    size -= 4;
  } while (c.measureText(text).width > w - 56 && size > 24);
  c.fillStyle = INK;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, w / 2, h / 2 + 4);
}
/** A floating label that follows `get()` every frame; an empty string hides it. */
export function LiveLabel({
  get,
  width = 2,
  wide = false,
  crisp = false,
  ...props
}: {
  get: () => string;
  width?: number;
  wide?: boolean;
  /** Draw the label at its true colours, so white stays white and text stays sharp. */
  crisp?: boolean;
  position?: [number, number, number];
}) {
  const w = wide ? 640 : 384;
  const live = useLiveCanvas(w, 160);
  const sprite = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const text = get();
    if (sprite.current) sprite.current.visible = text !== "";
    if (text) live.paint(text, (c, cw, ch) => drawLabel(c, text, cw, ch));
  });
  return (
    <sprite ref={sprite} scale={[width, (width * 160) / w, 1]} renderOrder={5} {...props}>
      <spriteMaterial
        map={live.texture}
        transparent
        depthTest={false}
        fog={false}
        toneMapped={!crisp}
      />
    </sprite>
  );
}
/** Pulls the camera back along its line of sight until `width` world units fit across the stage. */
export function FitCamera({
  from,
  target,
  width,
}: {
  from: [number, number, number];
  target: [number, number, number];
  width: number;
}) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = target;
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const look = new THREE.Vector3(tx, ty, tz);
    const line = new THREE.Vector3(fx, fy, fz).sub(look);
    const base = line.length();
    const aspect = size.width / Math.max(1, size.height);
    const need = width / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * aspect);
    camera.position.copy(look).addScaledVector(line.normalize(), Math.max(base, need));
    camera.lookAt(look);
  }, [camera, size, fx, fy, fz, tx, ty, tz, width]);
  return null;
}
export type Key = readonly [number, number, number, number];
/** Position along key frames of [time, x, y, z], with eased segments. Writes into `out`. */
export function track(keys: readonly Key[], t: number, out: THREE.Vector3) {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return out;
  if (t <= first[0]) return out.set(first[1], first[2], first[3]);
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (!a || !b || t > b[0]) continue;
    const raw = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
    const k = raw * raw * (3 - 2 * raw);
    return out.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k);
  }
  return out.set(last[1], last[2], last[3]);
}
export const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
