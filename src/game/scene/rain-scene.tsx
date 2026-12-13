import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RAIN, type RainState } from "@/game/sim/rain";
import { GARDEN } from "./palette";
import {
  Cloud,
  ReadySignal,
  SkyLights,
  hash,
  makeGlowTexture,
  makeGrainTexture,
  useDisposable,
} from "./shared";
import { FitCamera, LiveLabel, ease } from "./live";

const TOP = 6.4;
const GROUND = 0.75;
const LANE = 1.5;
const laneX = (lane: number) => (lane - (RAIN.LANES - 1) / 2) * LANE;
const dropY = (fall: number) => TOP - fall * (TOP - GROUND);
type Props = { sim: RefObject<RainState | null>; step: (dt: number) => void };
function DropMesh({ index, sim }: { index: number; sim: RefObject<RainState | null> }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const ring = useRef<THREE.Mesh>(null);
  const colours = useRef({
    blue: new THREE.Color(GARDEN.drop),
    gold: new THREE.Color(GARDEN.golden),
  });
  useFrame(({ clock }) => {
    const d = sim.current?.drops[index];
    const g = group.current;
    if (!g) return;
    g.visible = !!d;
    if (!d) return;
    g.position.set(laneX(d.lane), dropY(d.fall), 0);
    g.scale.setScalar(0.6 + 0.4 * ease(d.fall * 12));
    body.current?.color.copy(d.golden ? colours.current.gold : colours.current.blue);
    if (ring.current) {
      // The golden drop is also marked by a spinning ring and a star in its label.
      ring.current.visible = d.golden;
      ring.current.rotation.z = clock.elapsedTime * 2;
    }
  });
  return (
    <group ref={group} visible={false}>
      <mesh scale={[0.46, 0.5, 0.46]}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshStandardMaterial ref={body} color={GARDEN.drop} roughness={0.15} metalness={0.1} />
      </mesh>
      <mesh position-y={0.52} scale={[0.36, 0.5, 0.36]}>
        <coneGeometry args={[1, 1, 16]} />
        <meshStandardMaterial color={GARDEN.drop} roughness={0.15} transparent opacity={0.85} />
      </mesh>
      <mesh ref={ring} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.72, 0.05, 8, 24]} />
        <meshStandardMaterial
          color={GARDEN.golden}
          emissive={GARDEN.golden}
          emissiveIntensity={0.6}
        />
      </mesh>
      <LiveLabel
        wide
        width={1.95}
        position={[0, 1.2, 0.2]}
        get={() => {
          const d = sim.current?.drops[index];
          return d ? (d.golden ? `★ ${d.text}` : d.text) : "";
        }}
      />
    </group>
  );
}
function BurstMesh({
  index,
  sim,
  glow,
}: {
  index: number;
  sim: RefObject<RainState | null>;
  glow: THREE.Texture;
}) {
  const sprite = useRef<THREE.Sprite>(null);
  useFrame(() => {
    const b = sim.current?.bursts[index];
    const s = sprite.current;
    if (!s) return;
    s.visible = !!b;
    if (!b) return;
    const k = b.age / RAIN.BURST_TIME;
    s.position.set(laneX(b.lane), dropY(b.fall), 0.3);
    s.scale.setScalar(0.8 + ease(k) * (b.solved ? 3.2 : 2));
    s.material.opacity = 1 - k;
    s.material.color.set(b.solved ? "#ffffff" : GARDEN.cracked);
  });
  return (
    <sprite ref={sprite} visible={false}>
      <spriteMaterial map={glow} transparent depthWrite={false} fog={false} />
    </sprite>
  );
}
function World({ sim, step }: Props) {
  const grain = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(5, 3);
    return t;
  });
  const glow = useDisposable(makeGlowTexture);
  const flowers = useRef<(THREE.Group | null)[]>([]);
  const pots = useRef<(THREE.Group | null)[]>([]);
  const grown = useRef<number[]>(Array.from({ length: RAIN.FLOWERS }, () => 0));
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    const time = clock.elapsedTime;
    flowers.current.forEach((group, i) => {
      if (!group) return;
      const want = s && i < s.flowers ? 1 : 0.12;
      const now = (grown.current[i] =
        (grown.current[i] ?? 0) + (want - (grown.current[i] ?? 0)) * (1 - Math.exp(-5 * dt)));
      group.scale.set(0.5 + now * 0.5, now, 0.5 + now * 0.5);
      group.rotation.z = Math.sin(time * 1.4 + i) * 0.06 * now;
    });
    pots.current.forEach((group, i) => {
      if (!group) return;
      // Pots crack from the right, one for each drop that reaches the roof.
      const broken = s ? i >= s.pots : false;
      group.rotation.z += ((broken ? 1.25 : 0) - group.rotation.z) * (1 - Math.exp(-8 * dt));
      group.position.y = 0.2 - (broken ? 0.12 : 0);
    });
  });
  return (
    <>
      <SkyLights near={18} far={50} />
      {/* The rooftop */}
      <mesh position={[0, -0.25, 0.4]}>
        <boxGeometry args={[10.5, 0.5, 5.6]} />
        <meshStandardMaterial color={GARDEN.roof} map={grain} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.25, -2.2]}>
        <boxGeometry args={[10.5, 0.6, 0.35]} />
        <meshStandardMaterial color={GARDEN.roof} map={grain} roughness={0.95} />
      </mesh>
      {/* The flower bed */}
      <mesh position={[0, 0.06, -0.3]}>
        <boxGeometry args={[9.2, 0.16, 2.3]} />
        <meshStandardMaterial color={GARDEN.soil} roughness={1} />
      </mesh>
      {Array.from({ length: RAIN.FLOWERS }, (_, i) => {
        const row = i % 2;
        const column = Math.floor(i / 2);
        const petal = GARDEN.petals[i % GARDEN.petals.length] ?? GARDEN.petals[0];
        return (
          <group
            key={i}
            position={[-3.9 + column * 1.3 + row * 0.5, 0.12, -0.75 + row * 0.9]}
            ref={(el) => {
              flowers.current[i] = el;
            }}
          >
            <mesh position-y={0.5}>
              <cylinderGeometry args={[0.045, 0.06, 1, 6]} />
              <meshStandardMaterial color={GARDEN.stem} flatShading />
            </mesh>
            <mesh position={[0.16, 0.35, 0]} rotation-z={-0.9} scale={[0.22, 0.07, 0.12]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color={GARDEN.stem} flatShading />
            </mesh>
            {Array.from({ length: 6 }, (_, p) => (
              <mesh
                key={p}
                position={[
                  Math.cos((p / 6) * Math.PI * 2) * 0.24,
                  1.05,
                  Math.sin((p / 6) * Math.PI * 2) * 0.24,
                ]}
                scale={[0.2, 0.08, 0.2]}
              >
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color={petal} flatShading roughness={0.6} />
              </mesh>
            ))}
            <mesh position-y={1.08} scale={[0.15, 0.1, 0.15]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color={GARDEN.heart} flatShading />
            </mesh>
          </group>
        );
      })}
      {/* Three clay pots along the front edge */}
      {Array.from({ length: RAIN.POTS }, (_, i) => (
        <group
          key={i}
          position={[-2.6 + i * 2.6, 0.2, 2.1]}
          ref={(el) => {
            pots.current[i] = el;
          }}
        >
          <mesh position-y={0.32}>
            <cylinderGeometry args={[0.5, 0.34, 0.7, 12]} />
            <meshStandardMaterial color={GARDEN.pot} flatShading roughness={0.9} />
          </mesh>
          <mesh position-y={0.7}>
            <cylinderGeometry args={[0.56, 0.56, 0.12, 12]} />
            <meshStandardMaterial color={GARDEN.pot} flatShading roughness={0.9} />
          </mesh>
          <mesh position-y={0.95} scale={[0.3, 0.34, 0.3]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={GARDEN.stem} flatShading />
          </mesh>
        </group>
      ))}
      <Suspense fallback={null}>
        {[-3.6, 0, 3.6].map((x, i) => (
          <group key={i} position={[x, TOP + 1.3 + hash(i) * 0.3, -0.8]}>
            <Cloud scale={3.4} />
          </group>
        ))}
      </Suspense>
      {Array.from({ length: RAIN.MAX_DROPS + 1 }, (_, i) => (
        <DropMesh key={i} index={i} sim={sim} />
      ))}
      {Array.from({ length: RAIN.MAX_DROPS + 2 }, (_, i) => (
        <BurstMesh key={i} index={i} sim={sim} glow={glow} />
      ))}
    </>
  );
}
export default function RainScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 90, position: [0, 4.2, 11.5] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 4.2, 11.5]} target={[0, 3.5, 0]} width={8.6} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
