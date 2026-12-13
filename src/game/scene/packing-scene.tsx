import { useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PACKING, extent, type PackingState, type Shape } from "@/game/sim/packing";
import { PARCEL } from "./palette";
import { ReadySignal, SkyLights, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, LiveLabel, ease } from "./live";

const U = 0.5;
const SMALL = 0.36;
const [W, H, D] = PACKING.BOX;
const SLOT_X = [-1.95, 0, 1.95] as const;
const SLOT = { y: 0.75, z: 2.9 } as const;
const LAYER = 0.44;
type Props = {
  sim: RefObject<PackingState | null>;
  step: (dt: number) => void;
  onSelect: (index: number) => void;
  onPlace: () => void;
};
/** Cubes of a block, centred on the middle of its bounding box so turns pivot there. */
function centred(cells: Shape) {
  const [w, h, d] = extent(cells);
  return cells.map(([x, y, z]) => [x - (w - 1) / 2, y - (h - 1) / 2, z - (d - 1) / 2] as const);
}
function gapCentre(gap: Shape, out: THREE.Vector3) {
  let x = 0;
  let y = 0;
  let z = 0;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const c of gap)
    c.forEach((v, i) => {
      lo[i] = Math.min(lo[i] ?? v, v);
      hi[i] = Math.max(hi[i] ?? v, v);
    });
  x = ((lo[0] ?? 0) + (hi[0] ?? 0)) / 2;
  y = ((lo[1] ?? 0) + (hi[1] ?? 0)) / 2;
  z = ((lo[2] ?? 0) + (hi[2] ?? 0)) / 2;
  return out.set((x - (W - 1) / 2) * U, (y + 0.5) * U, (z - (D - 1) / 2) * U);
}
function World({ sim, step, onSelect, onPlace }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const cube = useDisposable(() => new THREE.BoxGeometry(1, 1, 1));
  const [, redraw] = useState(0);
  const shown = useRef("");
  const blocks = useRef<(THREE.Group | null)[]>([]);
  const turners = useRef<(THREE.Group | null)[]>([]);
  const rig = useRef<THREE.Group>(null);
  const crate = useRef<THREE.Group>(null);
  const stack = useRef<THREE.Group>(null);
  const rotors = useRef<(THREE.Mesh | null)[]>([]);
  const fx = useRef({ turns: 0, spinX: 0, spinY: 0, sunk: 0, lift: 0 });
  const centre = useRef(new THREE.Vector3());
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const f = fx.current;
    const time = clock.elapsedTime;
    const line = `${s.puzzles}|${s.turns}|${s.selected}|${s.layers}|${s.outcome}`;
    if (line !== shown.current) {
      shown.current = line;
      redraw((n) => n + 1);
    }
    // Each turn starts a quarter-turn back and eases to rest, so the block is seen turning.
    if (s.turns !== f.turns) {
      f.turns = s.turns;
      if (s.lastTurn?.axis === "y") f.spinY = (-s.lastTurn.dir * Math.PI) / 2;
      else if (s.lastTurn) f.spinX = (-s.lastTurn.dir * Math.PI) / 2;
    }
    const settle = Math.exp(-13 * dt);
    f.spinX *= settle;
    f.spinY *= settle;
    const anim = s.busy > 0 && s.last ? s.last : null;
    const p = anim ? 1 - s.busy / anim.total : 0;
    const packed = s.outcome === "lifted";
    gapCentre(s.puzzle.gap, centre.current);
    blocks.current.forEach((group, i) => {
      if (!group) return;
      const picked = i === s.selected;
      const x = SLOT_X[i] ?? 0;
      let y = SLOT.y + (picked ? 0.28 + Math.sin(time * 2.4) * 0.05 : 0);
      let z = SLOT.z;
      let px = x;
      let scale = SMALL * (picked ? 1.12 : 0.92);
      group.visible = !packed;
      if (anim && anim.choice === i) {
        const g = centre.current;
        if (anim.kind === "fit") {
          const k = ease(p / 0.85);
          px = x + (g.x - x) * k;
          z = SLOT.z + (g.z - SLOT.z) * k;
          y = y + (g.y - y) * k + Math.sin(Math.PI * k) * 1.3;
          scale = scale + (U - scale) * k;
        } else {
          // Not a fit: it goes most of the way, knocks against the crate and springs back.
          const k = Math.sin(Math.PI * Math.min(1, p)) * 0.72;
          px = x + (g.x - x) * k + Math.sin(time * 40) * 0.05 * k;
          z = SLOT.z + (g.z - SLOT.z) * k;
          y = y + (g.y + 0.5 - y) * k;
        }
      }
      group.position.set(px, y, z);
      group.scale.setScalar(scale);
      const turner = turners.current[i];
      if (turner) turner.rotation.set(picked ? f.spinX : 0, picked ? f.spinY : 0, 0);
    });
    if (crate.current)
      crate.current.position.x =
        anim && anim.kind !== "fit" ? Math.sin(time * 45) * 0.04 * (1 - p) : 0;
    // Finished layers sink under the working crate; the drone carries the lot.
    const below = s.layers - (packed || anim?.kind === "fit" ? 1 : 0);
    f.sunk += (below - f.sunk) * (1 - Math.exp(-7 * dt));
    if (stack.current) stack.current.position.y = -f.sunk * LAYER;
    if (packed) f.lift += dt;
    else f.lift = 0;
    if (rig.current)
      rig.current.position.y = f.lift * f.lift * 1.6 + (packed ? Math.sin(time * 3) * 0.04 : 0);
    rotors.current.forEach((rotor, i) => {
      if (rotor) rotor.rotation.y += dt * (packed ? 60 : 5) * (i % 2 ? 1 : -1);
    });
  });
  const s = sim.current;
  if (!s) return <SkyLights near={20} far={70} />;
  const gap = new Set(s.puzzle.gap.map((c) => c.join(",")));
  const packed = s.outcome === "lifted";
  const cells: [number, number, number, boolean][] = [];
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++)
      for (let z = 0; z < D; z++) {
        const hole = gap.has(`${x},${y},${z}`);
        if (!hole || packed) cells.push([x, y, z, hole]);
      }
  const fitting = s.busy > 0 && s.last?.kind === "fit";
  const done = s.layers - (packed || fitting ? 1 : 0);
  return (
    <>
      <SkyLights near={20} far={70} />
      <group ref={rig}>
        {/* The crate layer being packed. Tap it to drop the chosen block in. */}
        <group
          ref={crate}
          onClick={(e) => {
            e.stopPropagation();
            onPlace();
          }}
        >
          {cells.map(([x, y, z, hole]) => (
            <mesh
              key={`${x},${y},${z}`}
              geometry={cube}
              position={[(x - (W - 1) / 2) * U, (y + 0.5) * U, (z - (D - 1) / 2) * U]}
              scale={U * 0.97}
            >
              <meshStandardMaterial
                color={hole ? (PARCEL.blocks[s.selected] ?? PARCEL.crate) : PARCEL.crate}
                map={grain}
                roughness={0.85}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[W * U, D * U]} />
            <meshStandardMaterial color={PARCEL.inside} roughness={1} />
          </mesh>
        </group>
        <group ref={stack}>
          {Array.from({ length: PACKING.LAYERS }, (_, i) => (
            <group key={i} visible={i < done} position={[0, i * LAYER + LAYER / 2, 0]}>
              <mesh>
                <boxGeometry args={[W * U, LAYER - 0.03, D * U]} />
                <meshStandardMaterial color={PARCEL.done} map={grain} roughness={0.9} />
              </mesh>
              <mesh>
                <boxGeometry args={[W * U + 0.02, LAYER - 0.02, 0.22]} />
                <meshStandardMaterial color={PARCEL.tape} roughness={0.8} />
              </mesh>
            </group>
          ))}
          {/* Drone */}
          <group position-y={-0.16}>
            <mesh>
              <boxGeometry args={[2.3, 0.26, 2.3]} />
              <meshStandardMaterial color={PARCEL.drone} roughness={0.5} metalness={0.3} />
            </mesh>
            {[-1, 1].flatMap((sx) =>
              [-1, 1].map((sz, n) => (
                <group key={`${sx}${sz}`} position={[sx * 1.6, 0.05, sz * 1.6]}>
                  <mesh rotation-y={Math.atan2(sx, sz)} position={[-sx * 0.35, -0.02, -sz * 0.35]}>
                    <boxGeometry args={[0.16, 0.1, 1.1]} />
                    <meshStandardMaterial color={PARCEL.drone} roughness={0.5} />
                  </mesh>
                  <mesh position-y={0.1}>
                    <cylinderGeometry args={[0.1, 0.12, 0.22, 8]} />
                    <meshStandardMaterial color={PARCEL.drone} />
                  </mesh>
                  <mesh
                    position-y={0.24}
                    ref={(el) => {
                      rotors.current[(sx > 0 ? 2 : 0) + n] = el;
                    }}
                  >
                    <boxGeometry args={[1.25, 0.03, 0.13]} />
                    <meshStandardMaterial color={PARCEL.rotor} roughness={0.4} />
                  </mesh>
                </group>
              )),
            )}
          </group>
        </group>
      </group>
      {/* The three candidate blocks */}
      {s.puzzle.blocks.map((block, i) => (
        <group key={i}>
          <group
            ref={(el) => {
              blocks.current[i] = el;
            }}
            position={[SLOT_X[i] ?? 0, SLOT.y, SLOT.z]}
            scale={SMALL}
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(i);
            }}
          >
            <group
              ref={(el) => {
                turners.current[i] = el;
              }}
            >
              {centred(block).map(([x, y, z]) => (
                <mesh key={`${x},${y},${z}`} geometry={cube} position={[x, y, z]} scale={0.96}>
                  <meshStandardMaterial
                    color={PARCEL.blocks[i] ?? "#ffffff"}
                    map={grain}
                    roughness={0.6}
                    emissive={PARCEL.blocks[i] ?? "#000000"}
                    emissiveIntensity={i === s.selected ? 0.35 : 0}
                  />
                </mesh>
              ))}
            </group>
          </group>
          <LiveLabel
            position={[SLOT_X[i] ?? 0, SLOT.y - 0.95, SLOT.z + 0.3]}
            width={0.62}
            get={() => (sim.current?.outcome === "lifted" ? "" : String(i + 1))}
          />
        </group>
      ))}
    </>
  );
}
export default function PackingScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 100, position: [1.1, 5.6, 7.2] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[1.1, 5.6, 7.2]} target={[0, 0.1, 1.2]} width={7} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
