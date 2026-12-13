import { useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { APPROACHES, TRAM, type TramState } from "@/game/sim/tram";
import { JUNCTION } from "./palette";
import {
  ReadySignal,
  SkyLights,
  hash,
  makeGlowTexture,
  makeGrainTexture,
  useDisposable,
} from "./shared";
import { FitCamera, LiveLabel } from "./live";

/** Unit vectors from the crossing out along each approach: north is away from the camera. */
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
/** Trams keep to the left of their road, as in Hong Kong. */
const SIDE = 0.62;
const GATE_AT = TRAM.STOP - 1.25;
type Props = {
  sim: RefObject<TramState | null>;
  step: (dt: number) => void;
  onGate: (approach: number) => void;
};
function place(from: number, d: number, out: THREE.Object3D) {
  const [x, z] = DIRS[from] ?? DIRS[0];
  out.position.set(x * d + z * SIDE, 0, z * d - x * SIDE);
  out.rotation.y = Math.atan2(x, z);
}
function TramMesh({ index, sim }: { index: number; sim: RefObject<TramState | null> }) {
  const group = useRef<THREE.Group>(null);
  const paint = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    const t = sim.current?.trams[index];
    const g = group.current;
    if (!g) return;
    g.visible = !!t;
    if (!t) return;
    place(t.from, t.d, g);
    g.position.y = 0.08 + Math.abs(Math.sin(clock.elapsedTime * 9 + t.id)) * 0.015;
    paint.current?.color.set(JUNCTION.trams[t.route % JUNCTION.trams.length] ?? JUNCTION.trams[0]);
  });
  return (
    <group ref={group} visible={false}>
      <mesh position-y={0.38}>
        <boxGeometry args={[0.92, 0.55, 2]} />
        <meshStandardMaterial ref={paint} color={JUNCTION.trams[0]} flatShading roughness={0.6} />
      </mesh>
      <mesh position-y={0.74}>
        <boxGeometry args={[0.94, 0.16, 1.9]} />
        <meshStandardMaterial color={JUNCTION.glass} roughness={0.3} />
      </mesh>
      <mesh position-y={1.02}>
        <boxGeometry args={[0.92, 0.4, 2]} />
        <meshStandardMaterial color={JUNCTION.cream} flatShading roughness={0.7} />
      </mesh>
      <mesh position-y={1.26}>
        <boxGeometry args={[0.8, 0.08, 1.8]} />
        <meshStandardMaterial color={JUNCTION.post} roughness={0.8} />
      </mesh>
      {/* Headlight on the front, so the direction of travel is clear */}
      <mesh position={[0, 0.36, -1.01]}>
        <boxGeometry args={[0.5, 0.16, 0.04]} />
        <meshBasicMaterial color="#fff3cf" />
      </mesh>
      <LiveLabel
        width={0.9}
        position={[0, 1.85, 0]}
        get={() => {
          const t = sim.current?.trams[index];
          return t ? String(t.route) : "";
        }}
      />
    </group>
  );
}
function Gate({
  approach,
  sim,
  onGate,
}: {
  approach: number;
  sim: RefObject<TramState | null>;
  onGate: (approach: number) => void;
}) {
  const arm = useRef<THREE.Group>(null);
  const [x, z] = DIRS[approach] ?? DIRS[0];
  useFrame((_, delta) => {
    const open = sim.current?.gates[approach] ?? true;
    if (!arm.current) return;
    // Shut: the arm lies across the track. Open: it stands upright.
    const want = open ? Math.PI / 2 : 0;
    arm.current.rotation.z +=
      (want - arm.current.rotation.z) * (1 - Math.exp(-12 * Math.min(delta, 0.05)));
  });
  return (
    <>
      <group
        position={[x * GATE_AT + z * (SIDE + 0.85), 0, z * GATE_AT - x * (SIDE + 0.85)]}
        rotation-y={Math.atan2(x, z) + Math.PI}
      >
        <mesh position-y={0.5}>
          <cylinderGeometry args={[0.09, 0.11, 1, 8]} />
          <meshStandardMaterial color={JUNCTION.post} />
        </mesh>
        <group ref={arm} position-y={0.95}>
          <mesh position-x={0.85}>
            <boxGeometry args={[1.7, 0.14, 0.1]} />
            <meshStandardMaterial color={JUNCTION.arm} />
          </mesh>
          <mesh position-x={1.2}>
            <boxGeometry args={[0.36, 0.15, 0.11]} />
            <meshStandardMaterial color={JUNCTION.band} />
          </mesh>
          <mesh position-x={0.5}>
            <boxGeometry args={[0.36, 0.15, 0.11]} />
            <meshStandardMaterial color={JUNCTION.band} />
          </mesh>
        </group>
      </group>
      <LiveLabel
        wide
        width={3.4}
        position={[x * 5.6 - z * 2.3, 1.6, z * 5.6 + x * 2.3]}
        get={() =>
          `${APPROACHES[approach]?.[0] ?? ""} · ${(sim.current?.gates[approach] ?? true) ? "GO" : "STOP"}`
        }
      />
      {/* A wide invisible pad over the whole approach, so a thumb can work the gate */}
      <mesh
        position={[x * 5.2, 0.3, z * 5.2]}
        rotation-y={Math.atan2(x, z)}
        onPointerDown={(e) => {
          e.stopPropagation();
          onGate(approach);
        }}
      >
        <boxGeometry args={[4.4, 0.6, 7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}
function World({ sim, step, onGate }: Props) {
  const grain = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(8, 8);
    return t;
  });
  const glow = useDisposable(makeGlowTexture);
  const flash = useRef<THREE.Sprite>(null);
  useFrame((_, delta) => {
    step(Math.min(delta, 0.05));
    const s = sim.current;
    if (flash.current) {
      const k = s ? s.bump / TRAM.BUMP_TIME : 0;
      flash.current.visible = k > 0;
      flash.current.scale.setScalar(2 + (1 - k) * 6);
      flash.current.material.opacity = k;
    }
  });
  return (
    <>
      <SkyLights near={26} far={70} />
      <mesh position-y={-0.45}>
        <cylinderGeometry args={[12.5, 10.5, 0.9, 28]} />
        <meshStandardMaterial color={JUNCTION.island} map={grain} flatShading roughness={1} />
      </mesh>
      {[0, 1].map((turn) => (
        <group key={turn} rotation-y={(turn * Math.PI) / 2}>
          <mesh position-y={0.02}>
            <boxGeometry args={[2.9, 0.06, 23]} />
            <meshStandardMaterial color={JUNCTION.road} map={grain} roughness={0.95} />
          </mesh>
          {[-SIDE - 0.3, -SIDE + 0.3, SIDE - 0.3, SIDE + 0.3].map((x) => (
            <mesh key={x} position={[x, 0.07, 0]}>
              <boxGeometry args={[0.07, 0.04, 23]} />
              <meshStandardMaterial color={JUNCTION.rail} metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Little trees so the island never reads as a flat disc */}
      {Array.from({ length: 12 }, (_, i) => {
        const quarter = i % 4;
        const sx = quarter < 2 ? 1 : -1;
        const sz = quarter % 2 ? 1 : -1;
        return (
          <group key={i} position={[sx * (3 + hash(i) * 5), 0, sz * (3 + hash(i + 7) * 5)]}>
            <mesh position-y={0.35}>
              <cylinderGeometry args={[0.1, 0.13, 0.7, 6]} />
              <meshStandardMaterial color="#7a6450" flatShading />
            </mesh>
            <mesh position-y={1.05} scale={0.7 + hash(i + 3) * 0.5}>
              <dodecahedronGeometry args={[0.7, 0]} />
              <meshStandardMaterial color="#5f9478" flatShading roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      {[0, 1, 2, 3].map((a) => (
        <Gate key={a} approach={a} sim={sim} onGate={onGate} />
      ))}
      {Array.from({ length: TRAM.MAX_ACTIVE + 1 }, (_, i) => (
        <TramMesh key={i} index={i} sim={sim} />
      ))}
      <sprite ref={flash} position={[0, 1, 0]} visible={false}>
        <spriteMaterial map={glow} color="#fff3cf" transparent depthWrite={false} fog={false} />
      </sprite>
    </>
  );
}
export default function TramScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 120, position: [0, 15, 10] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 15, 10]} target={[0, 0, 0.4]} width={17.5} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
