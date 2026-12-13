import { useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CRANE, type CraneState } from "@/game/sim/crane";
import { HARBOUR } from "./palette";
import { ReadySignal, SkyLights, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, LiveLabel, track, type Key } from "./live";

const BASE = { x: -4, z: -1, jib: 5.2 } as const;
const SHIP = { x: 1, z: -2.6, deck: 0.75, sail: 2.4 } as const;
const BOX = { w: 1.15, h: 0.8, d: 1.1 } as const;
const CRATE_X = [-2.85, -0.95, 0.95, 2.85] as const;
const CRATE_Z = 1.3;
const REST: [number, number, number] = [0.2, 3.6, -2];
type Props = {
  sim: RefObject<CraneState | null>;
  step: (dt: number) => void;
  onPick: (choice: number) => void;
};
/** Where container number `i` sits on deck: four along the bottom, then four stacked on top. */
function slot(i: number, out: THREE.Vector3) {
  return out.set(
    SHIP.x - 1.95 + (i % 4) * 1.25,
    SHIP.deck + BOX.h / 2 + (i >= 4 ? BOX.h + 0.03 : 0),
    SHIP.z,
  );
}
function Container({ color, grain }: { color: string; grain: THREE.Texture }) {
  return (
    <>
      <mesh>
        <boxGeometry args={[BOX.w, BOX.h, BOX.d]} />
        <meshStandardMaterial color={color} map={grain} roughness={0.7} />
      </mesh>
      {[-0.36, 0, 0.36].map((x) => (
        <mesh key={x} position={[x, 0, BOX.d / 2 + 0.01]}>
          <boxGeometry args={[0.06, BOX.h * 0.86, 0.03]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
}
function World({ sim, step, onPick }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const water = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(14, 14);
    return t;
  });
  const jib = useRef<THREE.Group>(null);
  const trolley = useRef<THREE.Group>(null);
  const cable = useRef<THREE.Mesh>(null);
  const hook = useRef<THREE.Mesh>(null);
  const crates = useRef<(THREE.Group | null)[]>([]);
  const loaded = useRef<(THREE.Group | null)[]>([]);
  const ship = useRef<THREE.Group>(null);
  const float = useRef<THREE.Mesh>(null);
  const colors = useRef<number[]>([]);
  const fx = useRef({ sailed: 0 });
  const v = useRef({
    hook: new THREE.Vector3(...REST),
    crate: new THREE.Vector3(),
    to: new THREE.Vector3(),
  });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const time = clock.elapsedTime;
    const { hook: h, crate, to } = v.current;
    const swing = s.swing;
    const p = swing ? Math.min(1, swing.t / swing.total) : 0;
    water.offset.set(time * 0.006, time * 0.01);
    // Floating crates bob and drift; a chosen crate follows the hook instead.
    crates.current.forEach((group, i) => {
      if (!group) return;
      group.visible = !s.problem.sunk[i] && s.outcome === "loading";
      group.position.set(
        (CRATE_X[i] ?? 0) + Math.sin(time * 0.5 + i * 1.7) * 0.22,
        0.18 + Math.sin(time * 1.6 + i) * 0.07,
        CRATE_Z + Math.cos(time * 0.4 + i) * 0.12,
      );
      group.rotation.set(Math.sin(time * 1.3 + i) * 0.05, 0, Math.cos(time * 1.1 + i) * 0.05);
    });
    if (swing) {
      const picked = crates.current[swing.choice];
      const cx = CRATE_X[swing.choice] ?? 0;
      crate.set(cx, 0.18 + BOX.h / 2 + 0.25, CRATE_Z);
      if (swing.kind === "load") {
        slot(s.loaded, to);
        const keys: Key[] = [
          [0, ...REST],
          [0.3, crate.x, crate.y, crate.z],
          [0.38, crate.x, crate.y, crate.z],
          [0.68, (crate.x + to.x) / 2, 4, (crate.z + to.z) / 2],
          [0.94, to.x, to.y + BOX.h / 2 + 0.25, to.z],
          [1, to.x, to.y + BOX.h / 2 + 0.25, to.z],
        ];
        track(keys, p, h);
        if (picked && p >= 0.3) {
          picked.position.set(h.x, h.y - BOX.h / 2 - 0.25, h.z);
          picked.rotation.set(0, 0, Math.sin(time * 9) * 0.04 * (1 - p));
        }
        colors.current[s.loaded] = swing.choice;
      } else {
        const keys: Key[] = [
          [0, ...REST],
          [0.38, crate.x, crate.y, crate.z],
          [0.46, crate.x, crate.y, crate.z],
          [0.7, crate.x, 2.7, crate.z],
          [1, ...REST],
        ];
        track(keys, p, h);
        if (picked && p >= 0.38) {
          // The wrong crate slips off the hook and splashes into the harbour.
          const fall = Math.max(0, p - 0.7) / 0.3;
          const top = Math.min(h.y, 2.7) - BOX.h / 2 - 0.25;
          picked.position.set(crate.x, p < 0.7 ? top : top - fall * fall * 4.2, crate.z);
          picked.rotation.set(fall * 0.9, 0, fall * 0.5);
        }
      }
    } else h.lerp(to.set(...REST), 1 - Math.exp(-5 * dt));
    // The crane is posed from where the hook has to be.
    const dx = h.x - BASE.x;
    const dz = h.z - BASE.z;
    if (jib.current) jib.current.rotation.y = Math.atan2(-dz, dx);
    if (trolley.current) trolley.current.position.x = Math.hypot(dx, dz);
    const drop = BASE.jib - h.y;
    if (cable.current) {
      cable.current.scale.y = drop;
      cable.current.position.y = -drop / 2;
    }
    if (hook.current) hook.current.position.y = -drop;
    loaded.current.forEach((group, i) => {
      if (!group) return;
      group.visible = i < s.loaded;
      const color = HARBOUR.containers[colors.current[i] ?? i % 4];
      group.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial)
          if (color) child.material.color.set(color);
      });
    });
    if (float.current) float.current.position.y = 0.35 + (1 - s.left / CRANE.DURATION) * 1.7;
    // When the round ends the ship pulls away from the quay, loaded or not.
    if (s.outcome !== "loading") fx.current.sailed += dt;
    else fx.current.sailed = 0;
    if (ship.current) {
      const t = fx.current.sailed;
      ship.current.position.set(
        SHIP.x + Math.min(30, t * t * SHIP.sail * 0.5),
        Math.sin(time * 1.1) * 0.05,
        SHIP.z,
      );
      ship.current.rotation.z = Math.sin(time * 0.9) * 0.012;
    }
  });
  const at = new THREE.Vector3();
  return (
    <>
      <SkyLights near={26} far={80} />
      <mesh rotation-x={-Math.PI / 2} position-y={0}>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color={HARBOUR.water} map={water} roughness={0.35} metalness={0.1} />
      </mesh>
      {/* Quay with the tide gauge */}
      <mesh position={[-8, 0.35, -2]}>
        <boxGeometry args={[9.4, 1.3, 14]} />
        <meshStandardMaterial color={HARBOUR.quay} map={grain} roughness={0.95} />
      </mesh>
      <mesh position={[-3.15, 1.2, 1.4]}>
        <boxGeometry args={[0.14, 2.4, 0.14]} />
        <meshStandardMaterial color={HARBOUR.cabin} />
      </mesh>
      <mesh ref={float} position={[-3.15, 0.35, 1.4]}>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color={HARBOUR.float} roughness={0.5} />
      </mesh>
      {/* Crane */}
      <mesh position={[BASE.x, BASE.jib / 2 + 0.5, BASE.z]}>
        <boxGeometry args={[0.55, BASE.jib - 1, 0.55]} />
        <meshStandardMaterial color={HARBOUR.crane} map={grain} roughness={0.6} />
      </mesh>
      <mesh position={[BASE.x, 1.15, BASE.z]}>
        <boxGeometry args={[1.5, 0.3, 1.5]} />
        <meshStandardMaterial color={HARBOUR.steel} roughness={0.8} />
      </mesh>
      <group ref={jib} position={[BASE.x, BASE.jib, BASE.z]}>
        <mesh position={[3.1, 0.12, 0]}>
          <boxGeometry args={[9.2, 0.28, 0.34]} />
          <meshStandardMaterial color={HARBOUR.crane} map={grain} roughness={0.6} />
        </mesh>
        <mesh position={[-1.2, -0.1, 0]}>
          <boxGeometry args={[0.9, 0.7, 0.8]} />
          <meshStandardMaterial color={HARBOUR.steel} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color={HARBOUR.cabin} roughness={0.7} />
        </mesh>
        <group ref={trolley}>
          <mesh>
            <boxGeometry args={[0.5, 0.22, 0.5]} />
            <meshStandardMaterial color={HARBOUR.steel} />
          </mesh>
          <mesh ref={cable}>
            <cylinderGeometry args={[0.025, 0.025, 1, 6]} />
            <meshStandardMaterial color={HARBOUR.steel} />
          </mesh>
          <mesh ref={hook}>
            <boxGeometry args={[0.7, 0.14, 0.5]} />
            <meshStandardMaterial color={HARBOUR.float} roughness={0.5} />
          </mesh>
        </group>
      </group>
      {/* Ship */}
      <group ref={ship} position={[SHIP.x, 0, SHIP.z]}>
        <mesh position={[0.6, 0.3, 0]}>
          <boxGeometry args={[7.6, 0.9, 2.3]} />
          <meshStandardMaterial color={HARBOUR.hull} map={grain} roughness={0.7} />
        </mesh>
        <mesh position={[-3.6, 0.3, 0]} rotation-y={Math.PI / 4} scale={[1, 1, 1]}>
          <boxGeometry args={[1.62, 0.9, 1.62]} />
          <meshStandardMaterial color={HARBOUR.hull} map={grain} roughness={0.7} />
        </mesh>
        <mesh position={[0.6, SHIP.deck - 0.02, 0]}>
          <boxGeometry args={[7.5, 0.06, 2.2]} />
          <meshStandardMaterial color={HARBOUR.deck} map={grain} roughness={0.9} />
        </mesh>
        <mesh position={[3.5, SHIP.deck + 0.75, 0]}>
          <boxGeometry args={[1.3, 1.5, 1.8]} />
          <meshStandardMaterial color={HARBOUR.cabin} roughness={0.8} />
        </mesh>
        <mesh position={[3.5, SHIP.deck + 1.9, 0]}>
          <cylinderGeometry args={[0.24, 0.28, 0.9, 10]} />
          <meshStandardMaterial color={HARBOUR.float} roughness={0.6} />
        </mesh>
        {Array.from({ length: CRANE.SLOTS }, (_, i) => {
          slot(i, at);
          return (
            <group
              key={i}
              visible={false}
              position={[at.x - SHIP.x, at.y, 0]}
              ref={(el) => {
                loaded.current[i] = el;
              }}
            >
              <Container color={HARBOUR.containers[i % 4] ?? "#ffffff"} grain={grain} />
            </group>
          );
        })}
      </group>
      {/* The four answer crates in the water */}
      {CRATE_X.map((x, i) => (
        <group
          key={i}
          position={[x, 0.18, CRATE_Z]}
          ref={(el) => {
            crates.current[i] = el;
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onPick(i);
          }}
        >
          <group position-y={BOX.h / 2}>
            <Container color={HARBOUR.containers[i] ?? "#ffffff"} grain={grain} />
          </group>
          <LiveLabel
            position={[0, BOX.h + 0.55, 0]}
            width={1.7}
            get={() => {
              const s = sim.current;
              return s && !s.problem.sunk[i] ? String(s.problem.options[i] ?? "") : "";
            }}
          />
        </group>
      ))}
      {/* The sum on the next empty place on deck */}
      <SumSign sim={sim} />
    </>
  );
}
function SumSign({ sim }: { sim: RefObject<CraneState | null> }) {
  const group = useRef<THREE.Group>(null);
  const at = useRef(new THREE.Vector3());
  useFrame(() => {
    const s = sim.current;
    if (!s || !group.current) return;
    slot(Math.min(s.loaded, CRANE.SLOTS - 1), at.current);
    group.current.position.set(at.current.x, at.current.y + 2.3, at.current.z - 0.6);
  });
  return (
    <group ref={group}>
      <LiveLabel
        wide
        width={3.4}
        get={() => {
          const s = sim.current;
          return s && s.outcome === "loading" ? `${s.problem.text} = ?` : "";
        }}
      />
    </group>
  );
}
export default function CraneScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 120, position: [0.4, 6.4, 10] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0.4, 6.4, 10]} target={[-0.2, 1.7, -1]} width={10.6} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
