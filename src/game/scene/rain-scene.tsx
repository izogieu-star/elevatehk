import { Suspense, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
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
  reducedMotion,
  useDisposable,
} from "./shared";
import { FitCamera, LiveLabel, ease } from "./live";

const TOP = 6.4;
const GROUND = 0.75;
const LANE = 1.5;
/** Height of the flower bed's surface, where drops land and shadows lie. */
const BED = 0.15;
/** Part of a burst's life the shower spends travelling before its flower opens. */
const ARRIVE = 0.6;
const SPRAY = 5;
const BURSTS = RAIN.MAX_DROPS + 2;
const TOWERS = 15;
const laneX = (lane: number) => (lane - (RAIN.LANES - 1) / 2) * LANE;
const dropY = (fall: number) => TOP - fall * (TOP - GROUND);
const flowerAt = (i: number): [number, number, number] => {
  const row = i % 2;
  return [-3.9 + Math.floor(i / 2) * 1.3 + row * 0.5, 0.12, -0.75 + row * 0.9];
};
type Props = { sim: RefObject<RainState | null>; step: (dt: number) => void };
type Shared = { sim: RefObject<RainState | null>; glow: THREE.Texture };
function DropMesh({ index, sim, glow }: Shared & { index: number }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const ring = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.MeshBasicMaterial>(null);
  const colours = useRef({
    blue: new THREE.Color(GARDEN.drop),
    gold: new THREE.Color(GARDEN.golden),
  });
  useFrame(({ clock }) => {
    const d = sim.current?.drops[index];
    const g = group.current;
    if (!g) return;
    g.visible = !!d;
    if (shadow.current) shadow.current.visible = !!d;
    if (!d) return;
    g.position.set(laneX(d.lane), dropY(d.fall), 0);
    g.scale.setScalar(0.6 + 0.4 * ease(d.fall * 12));
    body.current?.color.copy(d.golden ? colours.current.gold : colours.current.blue);
    if (ring.current) {
      // The golden drop is also marked by a spinning ring and a star in its label.
      ring.current.visible = d.golden;
      ring.current.rotation.z = clock.elapsedTime * 2;
    }
    // A shadow on the bed marks where this drop will land; it tightens as the drop nears.
    if (shadow.current && shade.current) {
      shadow.current.position.set(laneX(d.lane), BED + 0.02, 0);
      shadow.current.scale.setScalar(1.7 - d.fall * 0.7);
      shade.current.opacity = 0.22 + d.fall * 0.5;
    }
  });
  return (
    <>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} visible={false} renderOrder={1}>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial
          ref={shade}
          map={glow}
          color={GARDEN.shade}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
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
          crisp
          width={2}
          position={[0, 1.25, 0.2]}
          get={() => {
            const d = sim.current?.drops[index];
            return d ? (d.golden ? `★ ${d.text}` : d.text) : "";
          }}
        />
      </group>
    </>
  );
}
function BurstMesh({ index, sim, glow }: Shared & { index: number }) {
  const sprite = useRef<THREE.Sprite>(null);
  const ripple = useRef<THREE.Mesh>(null);
  const wash = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const b = sim.current?.bursts[index];
    const s = sprite.current;
    if (!s) return;
    s.visible = !!b;
    // A drop that reaches the roof leaves a widening ring exactly where it landed.
    if (ripple.current) ripple.current.visible = !!b && !b.solved;
    if (!b) return;
    const k = b.age / RAIN.BURST_TIME;
    s.position.set(laneX(b.lane), dropY(b.fall), 0.3);
    s.scale.setScalar(0.8 + ease(k) * (b.solved ? 3.2 : 2));
    s.material.opacity = 1 - k;
    s.material.color.set(b.solved ? "#ffffff" : GARDEN.cracked);
    if (ripple.current && wash.current && !b.solved) {
      ripple.current.position.set(laneX(b.lane), BED + 0.03, 0);
      ripple.current.scale.setScalar(0.6 + ease(k) * 1.9);
      wash.current.opacity = (1 - k) * 0.9;
    }
  });
  return (
    <>
      <sprite ref={sprite} visible={false}>
        <spriteMaterial map={glow} transparent depthWrite={false} fog={false} />
      </sprite>
      <mesh ref={ripple} rotation-x={-Math.PI / 2} visible={false} renderOrder={2}>
        <ringGeometry args={[0.42, 0.56, 28]} />
        <meshBasicMaterial
          ref={wash}
          color={GARDEN.splash}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
/**
 * Two layers of flat tower silhouettes and a hill behind the roof, so the garden sits high
 * above a city. Unlit shapes only: the backdrop must cost almost nothing to draw.
 */
function Skyline() {
  const near = useRef<THREE.InstancedMesh>(null);
  const far = useRef<THREE.InstancedMesh>(null);
  const layers = useMemo(
    () =>
      [
        { z: -9, from: -14, gap: 2, min: 0.5, rise: 1.9 },
        { z: -15, from: -19, gap: 2.8, min: 1.7, rise: 2.1 },
      ].map((layer, n) =>
        Array.from({ length: TOWERS }, (_, i) => {
          const top = layer.min + hash(i * 3.3 + n * 50) * layer.rise;
          const width = 1.1 + hash(i * 5.1 + n * 70) * 0.9;
          const height = 12;
          return new THREE.Matrix4().compose(
            new THREE.Vector3(layer.from + i * layer.gap, top - height / 2, layer.z),
            new THREE.Quaternion(),
            new THREE.Vector3(width, height, 1),
          );
        }),
      ),
    [],
  );
  useLayoutEffect(() => {
    [near.current, far.current].forEach((mesh, n) => {
      if (!mesh) return;
      layers[n]?.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [layers]);
  return (
    <>
      <mesh position={[-7, 1.1, -21]} scale={[12, 2.7, 1]}>
        <circleGeometry args={[1, 24, 0, Math.PI]} />
        <meshBasicMaterial color={GARDEN.hill} />
      </mesh>
      {[far, near].map((ref, n) => (
        <instancedMesh
          key={n}
          ref={ref}
          args={[undefined, undefined, TOWERS]}
          frustumCulled={false}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color={GARDEN.towers[n === 0 ? 1 : 0]} />
        </instancedMesh>
      ))}
    </>
  );
}
function World({ sim, step }: Props) {
  const still = useMemo(reducedMotion, []);
  const grain = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(5, 3);
    return t;
  });
  const glow = useDisposable(makeGlowTexture);
  const flowers = useRef<(THREE.Group | null)[]>([]);
  const pots = useRef<(THREE.Group | null)[]>([]);
  const grown = useRef<number[]>(Array.from({ length: RAIN.FLOWERS }, () => 0));
  // Which flower each solved drop waters: the shower flies there before the flower opens.
  const watered = useRef({ count: 0, by: new Map<number, number>() });
  const spray = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    const time = still ? 0 : clock.elapsedTime;
    const w = watered.current;
    if (!s || s.flowers < w.count) {
      w.count = 0;
      w.by.clear();
    }
    const flying = new Set<number>();
    let used = 0;
    if (s) {
      for (const id of w.by.keys()) if (!s.bursts.some((b) => b.id === id)) w.by.delete(id);
      for (const b of s.bursts) {
        if (!b.solved) continue;
        if (!w.by.has(b.id) && w.count < RAIN.FLOWERS) w.by.set(b.id, w.count++);
        const flower = w.by.get(b.id);
        if (flower === undefined || still) continue;
        const k = b.age / RAIN.BURST_TIME / ARRIVE;
        if (k >= 1) continue;
        flying.add(flower);
        const [fx, fy, fz] = flowerAt(flower);
        const sx = laneX(b.lane);
        const sy = dropY(b.fall);
        for (let j = 0; j < SPRAY && spray.current; j++) {
          // Each bead trails the one before it along an arc from the burst to the flower.
          const t = ease(Math.min(1, Math.max(0, k * 1.25 - j * 0.07)));
          scratch.position.set(
            sx + (fx - sx) * t + Math.sin(j * 2.4) * 0.18 * (1 - t),
            sy + (fy + 0.9 - sy) * t + Math.sin(Math.PI * t) * 0.7,
            fz * t + 0.2 * (1 - t),
          );
          scratch.scale.setScalar(0.17 - j * 0.02);
          scratch.updateMatrix();
          spray.current.setMatrixAt(used++, scratch.matrix);
        }
      }
    }
    if (spray.current) {
      spray.current.count = used;
      spray.current.instanceMatrix.needsUpdate = true;
    }
    flowers.current.forEach((group, i) => {
      if (!group) return;
      const want = s && i < s.flowers && !flying.has(i) ? 1 : 0.12;
      const now = (grown.current[i] =
        (grown.current[i] ?? 0) + (want - (grown.current[i] ?? 0)) * (1 - Math.exp(-7 * dt)));
      // A little overshoot half-way up makes the bloom read as a pop, not a slide.
      const pop = still ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, (now - 0.12) / 0.88)));
      group.scale.set(0.5 + now * 0.5 + pop * 0.12, now + pop * 0.16, 0.5 + now * 0.5 + pop * 0.12);
      group.rotation.z = still ? 0 : Math.sin(time * 1.4 + i) * 0.06 * now;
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
      <Skyline />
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
        const petal = GARDEN.petals[i % GARDEN.petals.length] ?? GARDEN.petals[0];
        return (
          <group
            key={i}
            position={flowerAt(i)}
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
      {/* Three clay pots along the front edge, each sitting on its own soft shadow */}
      {Array.from({ length: RAIN.POTS }, (_, i) => (
        <mesh key={i} position={[-2.6 + i * 2.6, 0.012, 2.15]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[1.05, 24]} />
          <meshBasicMaterial
            map={glow}
            color={GARDEN.shade}
            transparent
            opacity={0.5}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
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
      {/* The shower that carries a solved drop's water to the flower it opens */}
      <instancedMesh
        ref={spray}
        args={[undefined, undefined, BURSTS * SPRAY]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial
          color={GARDEN.spray}
          emissive={GARDEN.spray}
          emissiveIntensity={0.35}
          roughness={0.2}
        />
      </instancedMesh>
      {Array.from({ length: RAIN.MAX_DROPS + 1 }, (_, i) => (
        <DropMesh key={i} index={i} sim={sim} glow={glow} />
      ))}
      {Array.from({ length: BURSTS }, (_, i) => (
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
