import { useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { WEAVE, letterAt, noteText, spot, traced, type WeaveState } from "@/game/sim/weave";
import { INK, TABLET, THREAD } from "./palette";
import { ReadySignal, SkyLights, hash, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, LiveLabel, ease, useLiveCanvas } from "./live";

const MAX_LETTERS = 7;
const STARS = 30;
type Props = {
  sim: RefObject<WeaveState | null>;
  step: (dt: number) => void;
  onTouch: (index: number) => void;
  onRelease: () => void;
};
type Pointer = RefObject<{ x: number; y: number; down: boolean }>;
function drawLetter(c: CanvasRenderingContext2D, letter: string, size: number, picked: boolean) {
  const r = size / 2;
  c.fillStyle = picked ? TABLET.right : TABLET.face;
  c.beginPath();
  c.arc(r, r, r - 10, 0, Math.PI * 2);
  c.fill();
  // A joined letter gets a heavy ring as well as a colour, and rises off the wheel.
  c.lineWidth = picked ? 20 : 7;
  c.strokeStyle = picked ? TABLET.edge : INK;
  c.stroke();
  c.fillStyle = INK;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 ${size * 0.56}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
  c.fillText(letter.toUpperCase(), r, r + size * 0.03);
}
function Stone({ index, sim, grain }: { index: number; sim: Props["sim"]; grain: THREE.Texture }) {
  const live = useLiveCanvas(256, 256);
  const group = useRef<THREE.Group>(null);
  const lift = useRef(0);
  useFrame(({ clock }, delta) => {
    const s = sim.current;
    const g = group.current;
    if (!g) return;
    const letter = s?.letters[index];
    g.visible = !!letter;
    if (!s || !letter) return;
    const picked = s.trace.includes(index);
    live.paint(`${letter}${picked}`, (c, w) => drawLetter(c, letter, w, picked));
    lift.current += ((picked ? 1 : 0) - lift.current) * (1 - Math.exp(-14 * Math.min(delta, 0.05)));
    const p = spot(index, s.letters.length);
    let scale = 0.3 + 0.7 * ease(s.age / 0.35 - index * 0.1);
    let rise = Math.sin(clock.elapsedTime * 1.2 + index * 1.9) * 0.04;
    if (s.swap > 0) {
      // A finished wheel drifts up and away before the next one arrives.
      const k = 1 - s.swap / WEAVE.SWAP_TIME;
      scale *= 1 - ease((k - 0.5) / 0.5);
      rise += ease(k) * 0.5;
    }
    g.position.set(p.x, p.y + rise, lift.current * 0.5);
    g.scale.setScalar(Math.max(0.001, scale * (1 + lift.current * 0.08)));
  });
  return (
    <group ref={group}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.62, 0.56, 0.26, 28]} />
        <meshStandardMaterial color={TABLET.stone} map={grain} flatShading roughness={0.95} />
      </mesh>
      <mesh position-z={0.135}>
        <circleGeometry args={[0.57, 40]} />
        <meshBasicMaterial map={live.texture} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}
/** The line: one flat strip between each pair of joined letters, and one out to the finger. */
function Thread({ sim, pointer }: { sim: Props["sim"]; pointer: Pointer }) {
  const strips = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const s = sim.current;
    const points = s ? s.trace.map((i) => spot(i, s.letters.length)) : [];
    if (points.length && pointer.current.down) points.push(pointer.current);
    for (let k = 0; k < MAX_LETTERS; k++) {
      const strip = strips.current[k];
      if (!strip) continue;
      const a = points[k];
      const b = points[k + 1];
      strip.visible = !!a && !!b;
      if (!a || !b) continue;
      strip.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.02);
      strip.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      strip.scale.x = Math.max(0.001, Math.hypot(b.x - a.x, b.y - a.y));
    }
  });
  return (
    <>
      {Array.from({ length: MAX_LETTERS }, (_, k) => (
        <mesh
          key={k}
          visible={false}
          ref={(mesh) => {
            strips.current[k] = mesh;
          }}
        >
          <planeGeometry args={[1, 0.17]} />
          <meshBasicMaterial color={THREAD.line} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
/** Far stars: one more turns gold for every word woven this round. */
function Stars({ sim }: { sim: Props["sim"] }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const shown = useRef(-1);
  const tools = useMemo(
    () => ({
      at: new THREE.Object3D(),
      dim: new THREE.Color(THREAD.dim),
      lit: new THREE.Color(THREAD.lit),
    }),
    [],
  );
  useFrame(() => {
    const woven = sim.current?.woven ?? 0;
    const m = mesh.current;
    if (!m || woven === shown.current) return;
    shown.current = woven;
    for (let i = 0; i < STARS; i++) {
      const lit = i < woven;
      const side = i % 2 ? 1 : -1;
      tools.at.position.set(
        side * (3.3 + hash(i) * 2.6),
        (hash(i + 40) - 0.5) * 8.6,
        -2.5 - hash(i + 80) * 2,
      );
      tools.at.rotation.z = hash(i + 9) * Math.PI;
      tools.at.scale.setScalar(lit ? 2 : 0.9);
      tools.at.updateMatrix();
      m.setMatrixAt(i, tools.at.matrix);
      m.setColorAt(i, lit ? tools.lit : tools.dim);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, STARS]}>
      <octahedronGeometry args={[0.1, 0]} />
      <meshBasicMaterial toneMapped={false} fog={false} />
    </instancedMesh>
  );
}
function World({ sim, step, onTouch, onRelease }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const pointer: Pointer = useRef({ x: 0, y: 0, down: false });
  useFrame((_, delta) => step(Math.min(delta, 0.05)));
  const reach = (e: ThreeEvent<PointerEvent>) => {
    pointer.current.x = e.point.x;
    pointer.current.y = e.point.y;
    const i = letterAt(e.point.x, e.point.y, sim.current?.letters.length ?? 0);
    if (i >= 0) onTouch(i);
  };
  const drop = () => {
    if (!pointer.current.down) return;
    pointer.current.down = false;
    onRelease();
  };
  return (
    <>
      <SkyLights near={14} far={40} />
      <Stars sim={sim} />
      <Thread sim={sim} pointer={pointer} />
      {Array.from({ length: MAX_LETTERS }, (_, i) => (
        <Stone key={i} index={i} sim={sim} grain={grain} />
      ))}
      <LiveLabel
        crisp
        width={2.5}
        position={[0, 0, 0.7]}
        get={() => {
          const s = sim.current;
          if (!s) return "";
          return traced(s).toUpperCase() || (s.note ? noteText(s.note) : "");
        }}
      />
      {/* One unseen sheet over the wheel takes the whole drag, so the line never loses the finger. */}
      <mesh
        position-z={0.14}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.target as Element).setPointerCapture(e.pointerId);
          pointer.current.down = true;
          reach(e);
        }}
        onPointerMove={(e) => {
          if (pointer.current.down) reach(e);
        }}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        <planeGeometry args={[60, 60]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}
export default function WeaveScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 44, near: 0.1, far: 80, position: [0, 0, 8.6] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 0, 8.6]} target={[0, 0, 0]} width={6} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
