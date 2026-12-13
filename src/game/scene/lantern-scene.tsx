import { useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LANTERN, COLOURS, type Lamp, type LanternState } from "@/game/sim/lantern";
import { BRIDGE, INK, INKS } from "./palette";
import { ReadySignal, SkyLights, makeGlowTexture, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, ease, useLiveCanvas } from "./live";
import { drawPattern } from "./patterns";

/** Four big lanterns in two rows, numbered in reading order, so each is easy to read and tap on a phone. */
const SLOTS = [
  [-1.3, 3.2],
  [1.3, 3.2],
  [-1.3, 0.7],
  [1.3, 0.7],
] as const;
const SIZE = 1.95;
const ROPE_Y = 4.95;
const HOOK_GAP = 0.47;
const hookX = (i: number) => (i - (LANTERN.LANTERNS - 1) / 2) * HOOK_GAP;
type Props = {
  sim: RefObject<LanternState | null>;
  step: (dt: number) => void;
  onPick: (choice: number) => void;
};
/** A lantern face: the ink's pattern all over, with the colour word on a plate in the same ink. */
function drawFace(c: CanvasRenderingContext2D, lamp: Lamp | null, number: number) {
  const ink = lamp ? INKS[lamp.ink] : undefined;
  const twin = lamp ? COLOURS[lamp.ink] : undefined;
  const word = lamp ? COLOURS[lamp.word] : undefined;
  if (!lamp || !ink || !twin || !word) {
    c.fillStyle = BRIDGE.paper;
    c.fillRect(0, 0, 256, 256);
    return;
  }
  drawPattern(c, twin.pattern, ink, 256);
  c.fillStyle = BRIDGE.paper;
  c.beginPath();
  c.roundRect(14, 74, 228, 108, 30);
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let size = 78;
  do {
    c.font = `900 ${size}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
    size -= 3;
  } while (c.measureText(word.name).width > 204 && size > 26);
  c.fillText(word.name, 128, 131);
  c.fillStyle = BRIDGE.paper;
  c.beginPath();
  c.arc(128, 214, 19, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = INK;
  c.font = `800 24px "Plus Jakarta Sans", sans-serif`;
  c.fillText(String(number), 128, 216);
}
function World({ sim, step, onPick }: Props) {
  const grain = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(6, 1);
    return t;
  });
  const glow = useDisposable(makeGlowTexture);
  const faces = [
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
  ];
  const lamps = useRef<(THREE.Group | null)[]>([]);
  const hung = useRef<(THREE.Group | null)[]>([]);
  const fx = useRef({ age: 1, was: false });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const f = fx.current;
    const time = clock.elapsedTime;
    const anim = s.busy > 0 && s.last ? s.last : null;
    const p = anim ? 1 - s.busy / anim.total : 1;
    if (f.was && !anim) f.age = 0;
    f.was = !!anim;
    f.age = Math.min(1, f.age + dt * 4);
    const row = anim ? anim.row : s.row;
    const done = s.outcome !== "hanging";
    faces.forEach((face, i) => {
      const lamp = row.lamps[i] ?? null;
      face.paint(`${lamp?.word}|${lamp?.ink}`, (c) => drawFace(c, lamp, i + 1));
    });
    // The lantern being hung travels to the next free hook on the rope.
    const hookIndex = Math.max(0, s.hung - 1);
    lamps.current.forEach((group, i) => {
      if (!group) return;
      const [x, y] = SLOTS[i] ?? SLOTS[0];
      const chosen = anim?.choice === i;
      let px: number = x;
      let py: number = y + Math.sin(time * 1.3 + i * 1.9) * 0.05;
      let scale = done ? 0 : anim ? 1 : 0.4 + 0.6 * ease(f.age);
      let tilt = Math.sin(time * 1.1 + i) * 0.04;
      if (anim?.ok) {
        if (chosen) {
          const k = ease(p / 0.85);
          px = x + (hookX(hookIndex) - x) * k;
          py = y + (ROPE_Y - 0.42 - y) * k + Math.sin(Math.PI * k) * 0.5;
          scale = 1 + (0.19 - 1) * k;
        } else scale = 1 - ease(p / 0.5);
      } else if (anim && chosen) {
        // A wrong lantern slips off and tumbles into the gorge.
        const k = ease(p / 0.8);
        py = y - k * 5;
        tilt = k * 1.6;
        scale = 1 - 0.4 * k;
      }
      group.position.set(px, py, 0);
      group.rotation.z = tilt;
      group.scale.setScalar(Math.max(0.001, scale));
      group.visible = scale > 0.01;
    });
    const settled = s.hung - (anim?.ok ? 1 : 0);
    hung.current.forEach((group, i) => {
      if (!group) return;
      group.visible = i < settled;
      group.rotation.z = Math.sin(time * 1.6 + i * 0.8) * (s.outcome === "lit" ? 0.22 : 0.07);
    });
  });
  return (
    <>
      <SkyLights near={20} far={55} />
      {/* The bridge: deck, posts and the rope the lanterns hang from */}
      <mesh position={[0, -0.75, 0.3]}>
        <boxGeometry args={[11, 0.35, 2.6]} />
        <meshStandardMaterial color={BRIDGE.deck} map={grain} roughness={0.9} />
      </mesh>
      {[-4.2, 4.2].map((x) => (
        <mesh key={x} position={[x, 2.3, -0.6]}>
          <boxGeometry args={[0.3, 6.2, 0.3]} />
          <meshStandardMaterial color={BRIDGE.post} flatShading roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, ROPE_Y, -0.6]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, 8.6, 6]} />
        <meshStandardMaterial color={BRIDGE.rope} />
      </mesh>
      <mesh position={[0, 0.05, -0.75]}>
        <boxGeometry args={[8.6, 0.12, 0.12]} />
        <meshStandardMaterial color={BRIDGE.post} />
      </mesh>
      {Array.from({ length: LANTERN.LANTERNS }, (_, i) => (
        <group key={i} position={[hookX(i), ROPE_Y, -0.6]}>
          <mesh position-y={-0.08}>
            <sphereGeometry args={[0.035, 6, 5]} />
            <meshStandardMaterial color={BRIDGE.rope} />
          </mesh>
          <group
            visible={false}
            ref={(el) => {
              hung.current[i] = el;
            }}
          >
            <mesh position-y={-0.4}>
              <boxGeometry args={[0.32, 0.42, 0.32]} />
              <meshStandardMaterial
                color={BRIDGE.glow}
                emissive={BRIDGE.glow}
                emissiveIntensity={0.7}
                roughness={0.6}
              />
            </mesh>
            <mesh position-y={-0.16}>
              <boxGeometry args={[0.36, 0.06, 0.36]} />
              <meshStandardMaterial color={BRIDGE.cap} />
            </mesh>
            <sprite position={[0, -0.4, 0.3]} scale={[1.1, 1.1, 1]}>
              <spriteMaterial
                map={glow}
                color={BRIDGE.glow}
                transparent
                opacity={0.55}
                depthWrite={false}
                fog={false}
              />
            </sprite>
          </group>
        </group>
      ))}
      {SLOTS.map(([x, y], i) => (
        <group
          key={i}
          position={[x, y, 0]}
          ref={(el) => {
            lamps.current[i] = el;
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onPick(i);
          }}
        >
          <mesh>
            <boxGeometry args={[SIZE, SIZE, 0.7]} />
            <meshStandardMaterial color={BRIDGE.paper} roughness={0.8} />
          </mesh>
          <mesh position-z={0.356}>
            <planeGeometry args={[SIZE - 0.12, SIZE - 0.12]} />
            <meshStandardMaterial map={faces[i]?.texture ?? null} roughness={0.75} />
          </mesh>
          <mesh position-y={SIZE / 2 + 0.07}>
            <boxGeometry args={[SIZE + 0.14, 0.14, 0.84]} />
            <meshStandardMaterial color={BRIDGE.cap} roughness={0.7} />
          </mesh>
          <mesh position-y={-SIZE / 2 - 0.07}>
            <boxGeometry args={[SIZE + 0.14, 0.14, 0.84]} />
            <meshStandardMaterial color={BRIDGE.cap} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </>
  );
}
export default function LanternScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 90, position: [0, 2.4, 10.5] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 2.4, 10.5]} target={[0, 2.3, 0]} width={7.4} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
