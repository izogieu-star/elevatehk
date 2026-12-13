import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MATCH, type MatchState, type Side } from "@/game/sim/match";
import { INK, TABLET } from "./palette";
import { Cloud, ReadySignal, SkyLights, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, ease, useLiveCanvas } from "./live";

/** Words sit in a narrow column, meanings in a wide one, so a whole meaning is readable on a phone. */
const COLUMN = [
  { x: -2.25, w: 2.1 },
  { x: 1.2, w: 4.3 },
] as const;
const ROW_GAP = 1.32;
const TILE_H = 1.12;
type Props = {
  sim: RefObject<MatchState | null>;
  step: (dt: number) => void;
  onTap: (side: Side, slot: number) => void;
};
function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function drawTile(
  c: CanvasRenderingContext2D,
  text: string,
  w: number,
  h: number,
  look: "idle" | "picked" | "clearing" | "miss",
  number: number,
) {
  c.fillStyle =
    look === "picked"
      ? TABLET.picked
      : look === "clearing"
        ? TABLET.right
        : look === "miss"
          ? TABLET.wrong
          : TABLET.face;
  c.beginPath();
  c.roundRect(8, 8, w - 16, h - 16, 30);
  c.fill();
  c.lineWidth = look === "picked" ? 14 : 6;
  c.strokeStyle = look === "picked" ? TABLET.edge : INK;
  c.stroke();
  c.fillStyle = INK;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let size = 64;
  let lines: string[] = [];
  do {
    c.font = `800 ${size}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
    lines = wrap(c, text, w - 90);
    size -= 4;
  } while ((lines.length * (size + 12) > h - 44 || lines.length > 3) && size > 24);
  const gap = size + 14;
  lines.forEach((line, i) =>
    c.fillText(line, w / 2, h / 2 + 4 + (i - (lines.length - 1) / 2) * gap),
  );
  // A tick or cross as well as the colour, and the key that picks this tile.
  c.font = `800 30px "Plus Jakarta Sans", sans-serif`;
  c.textAlign = "left";
  if (look === "clearing") c.fillText("✓", 26, 38);
  else if (look === "miss") c.fillText("✗", 26, 38);
  else {
    c.globalAlpha = 0.45;
    c.fillText(String(number), 26, 38);
    c.globalAlpha = 1;
  }
}
function TileMesh({
  side,
  slot,
  sim,
  onTap,
  grain,
}: {
  side: Side;
  slot: number;
  sim: RefObject<MatchState | null>;
  onTap: Props["onTap"];
  grain: THREE.Texture;
}) {
  const column = COLUMN[side];
  const px = Math.round(column.w * 190);
  const live = useLiveCanvas(px, 224);
  const group = useRef<THREE.Group>(null);
  const lift = useRef(0);
  useFrame(({ clock }, delta) => {
    const s = sim.current;
    const g = group.current;
    if (!g) return;
    const t = s?.columns[side][slot];
    g.visible = !!t;
    if (!s || !t) return;
    const rows = s.columns[0].length;
    const picked = s.pick?.side === side && s.pick.slot === slot;
    const look = t.state === "idle" ? (picked ? "picked" : "idle") : t.state;
    const text = side === 0 ? (s.words[t.word]?.word ?? "") : (s.words[t.word]?.meaning ?? "");
    const number = side * rows + slot + 1;
    live.paint(`${text}|${look}`, (c, w, h) => drawTile(c, text, w, h, look, number));
    const time = clock.elapsedTime;
    lift.current += ((picked ? 1 : 0) - lift.current) * (1 - Math.exp(-14 * Math.min(delta, 0.05)));
    let x: number = column.x;
    let y = ((rows - 1) / 2 - slot) * ROW_GAP + Math.sin(time * 1.3 + slot * 1.7 + side) * 0.035;
    let scale = 0.35 + 0.65 * ease(t.age / 0.28);
    if (t.state === "clearing") {
      const k = 1 - t.t / MATCH.CLEAR_TIME;
      x *= 1 - 0.55 * ease(k / 0.6);
      y += 0.25 * ease(k);
      scale *= 1 - ease((k - 0.45) / 0.55);
    } else if (t.state === "miss") x += Math.sin(time * 46) * 0.07;
    g.position.set(x, y, lift.current * 0.55);
    g.rotation.y = (side === 0 ? 0.13 : -0.1) * (1 - lift.current);
    g.scale.setScalar(Math.max(0.001, scale));
  });
  return (
    <group
      ref={group}
      onPointerDown={(e) => {
        e.stopPropagation();
        onTap(side, slot);
      }}
    >
      <mesh position-z={-0.16}>
        <boxGeometry args={[column.w, TILE_H, 0.3]} />
        <meshStandardMaterial color={TABLET.stone} map={grain} flatShading roughness={0.95} />
      </mesh>
      <mesh position-z={0.001}>
        <planeGeometry args={[column.w - 0.1, TILE_H - 0.1]} />
        <meshBasicMaterial map={live.texture} toneMapped={false} />
      </mesh>
    </group>
  );
}
function World({ sim, step, onTap }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const clouds = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    step(Math.min(delta, 0.05));
    if (clouds.current) clouds.current.position.x = Math.sin(clock.elapsedTime * 0.08) * 1.2;
  });
  return (
    <>
      <SkyLights near={14} far={40} />
      <Suspense fallback={null}>
        <group ref={clouds}>
          {[
            [-4.6, 2.6, -5, 2.4],
            [4.2, -2.2, -6, 3],
            [0.5, 3.4, -8, 3.4],
            [-3.2, -3, -4, 1.8],
          ].map(([x, y, z, scale], i) => (
            <group key={i} position={[x ?? 0, y ?? 0, z ?? 0]}>
              <Cloud scale={scale ?? 1} />
            </group>
          ))}
        </group>
      </Suspense>
      {([0, 1] as const).flatMap((side) =>
        Array.from({ length: MATCH.ROWS }, (_, slot) => (
          <TileMesh
            key={`${side}${slot}`}
            side={side}
            slot={slot}
            sim={sim}
            onTap={onTap}
            grain={grain}
          />
        )),
      )}
    </>
  );
}
export default function MatchScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 44, near: 0.1, far: 80, position: [0, 0.4, 7.6] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 0.4, 7.6]} target={[0, 0, 0]} width={7} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
