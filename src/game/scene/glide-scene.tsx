import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GlideState } from "@/game/sim/glide";
import { BIRD, STONE } from "./palette";
import {
  Cloud,
  ReadySignal,
  SkyLights,
  hash,
  makeGlowTexture,
  makeGrainTexture,
  makeRockGeometry,
  useDisposable,
} from "./shared";

const FLIGHT = { LOW: -2.6, HIGH: 2.6, SPEED: 14, FOLLOW: 4, HOME_DISTANCE: 150 } as const;
const FLAP = { REST: 7, BOOST: 16, SWING: 0.75 } as const;
const CLOUDS = { COUNT: 14, SPAN: 120 } as const;
const ISLETS = { COUNT: 5, SPAN: 130 } as const;
type Props = { sim: RefObject<GlideState | null>; step: (dt: number) => void };

function Bird({ wings }: { wings: RefObject<(THREE.Group | null)[]> }) {
  return (
    <group>
      <mesh scale={[0.42, 0.38, 0.78]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color={BIRD.body} flatShading roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.2, -0.66]}>
        <sphereGeometry args={[0.27, 12, 9]} />
        <meshStandardMaterial color={BIRD.body} flatShading roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.17, -0.98]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[0.09, 0.26, 6]} />
        <meshStandardMaterial color={BIRD.beak} flatShading />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.17, 0.27, -0.84]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshBasicMaterial color={BIRD.eye} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, 0.86]} rotation-x={-0.2} scale={[0.34, 0.05, 0.42]}>
        <coneGeometry args={[1, 1.4, 4]} />
        <meshStandardMaterial color={BIRD.wing} flatShading />
      </mesh>
      {[-1, 1].map((side, i) => (
        <group
          key={side}
          position={[side * 0.3, 0.12, -0.05]}
          ref={(el) => {
            wings.current[i] = el;
          }}
        >
          <mesh position={[side * 0.62, 0, 0.05]} scale={[1.25, 0.06, 0.62]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={BIRD.wing} flatShading roughness={0.6} />
          </mesh>
          {side === -1 && (
            <mesh position={[-0.55, 0, 0.05]} scale={[0.22, 0.1, 0.68]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color={BIRD.band} roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function World({ sim, step }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const glow = useDisposable(makeGlowTexture);
  const rock = useDisposable(() => makeRockGeometry(8));
  const bird = useRef<THREE.Group>(null);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const clouds = useRef<(THREE.Group | null)[]>([]);
  const islets = useRef<THREE.Mesh[]>([]);
  const home = useRef<THREE.Group>(null);
  const rest = useRef<THREE.Group>(null);
  const fly = useRef({ y: 0, phase: 0, travelled: 0, started: false });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const f = fly.current;
    const flying = s.outcome === "flying";
    if (flying) f.travelled += FLIGHT.SPEED * dt;
    const homeZ = -(1 - s.distance) * FLIGHT.HOME_DISTANCE;
    const want =
      s.outcome === "home"
        ? 0.6
        : s.outcome === "resting"
          ? FLIGHT.LOW - 0.5
          : FLIGHT.LOW + (FLIGHT.HIGH - FLIGHT.LOW) * s.altitude;
    const before = f.y;
    f.y = f.started ? f.y + (want - f.y) * (1 - Math.exp(-FLIGHT.FOLLOW * dt)) : want;
    f.started = true;
    const climb = (f.y - before) / dt;
    f.phase += dt * (flying ? (s.boost > 0 ? FLAP.BOOST : FLAP.REST) : 1.5);
    const swing = flying ? FLAP.SWING * (0.55 + s.altitude * 0.45) : 0.15;
    wings.current.forEach((wing, i) => {
      if (wing) wing.rotation.z = (i ? -1 : 1) * (Math.sin(f.phase) * swing - 0.1);
    });
    if (bird.current) {
      bird.current.position.y = f.y + (flying ? Math.sin(clock.elapsedTime * 2.2) * 0.08 : 0);
      bird.current.rotation.x = THREE.MathUtils.clamp(climb * 0.09, -0.45, 0.45);
      bird.current.rotation.z = flying ? Math.sin(clock.elapsedTime * 1.3) * 0.06 : 0;
    }
    // Three depths of cloud slide past at different speeds.
    clouds.current.forEach((cloud, i) => {
      if (!cloud) return;
      const depth = i % 3;
      const z =
        (i * (CLOUDS.SPAN / CLOUDS.COUNT) + f.travelled * (0.35 + depth * 0.4)) % CLOUDS.SPAN;
      const side = i % 2 ? 1 : -1;
      // The lowest layer is a wide bank under the flight path; the others pass at the sides.
      if (depth === 2)
        cloud.position.set(side * hash(i) * 10, -7.6 + hash(i + 5), z - CLOUDS.SPAN + 14);
      else
        cloud.position.set(
          side * (4 + depth * 5 + hash(i) * 6),
          -2 + hash(i + 5) * 7,
          z - CLOUDS.SPAN + 14,
        );
    });
    islets.current.forEach((islet, i) => {
      const z = (i * (ISLETS.SPAN / ISLETS.COUNT) + f.travelled) % ISLETS.SPAN;
      islet.position.set(
        (i % 2 ? 1 : -1) * (9 + hash(i + 2) * 8),
        -3 + hash(i + 7) * 5,
        z - ISLETS.SPAN + 12,
      );
    });
    if (home.current) {
      home.current.visible = s.distance > 0.55;
      home.current.position.set(0, -0.9, homeZ);
    }
    if (rest.current) {
      rest.current.visible = s.outcome === "resting";
      rest.current.position.y = f.y - 1.25;
    }
  });
  return (
    <>
      <SkyLights near={22} far={85} />
      <sprite position={[-6, 10, -70]} scale={[38, 38, 1]}>
        <spriteMaterial map={glow} color="#fff3cf" transparent depthWrite={false} fog={false} />
      </sprite>
      <group ref={bird} scale={1.25}>
        <Bird wings={wings} />
      </group>
      {Array.from({ length: ISLETS.COUNT }, (_, i) => (
        <mesh
          key={i}
          geometry={rock}
          scale={1.2 + hash(i + 11) * 1.6}
          ref={(el) => {
            if (el) islets.current[i] = el;
          }}
        >
          <meshStandardMaterial color={STONE.rock} map={grain} flatShading roughness={0.95} />
        </mesh>
      ))}
      {/* Home: a floating island with a tree and a nest. */}
      <group ref={home} visible={false}>
        <mesh geometry={rock} scale={[3.4, 2.6, 3.4]}>
          <meshStandardMaterial color={STONE.rock} map={grain} flatShading roughness={0.95} />
        </mesh>
        <mesh position-y={0.62}>
          <cylinderGeometry args={[2.9, 3.1, 0.3, 12]} />
          <meshStandardMaterial color={STONE.moss} map={grain} flatShading roughness={0.9} />
        </mesh>
        <mesh position={[1.5, 1.5, -0.6]}>
          <cylinderGeometry args={[0.16, 0.22, 1.5, 6]} />
          <meshStandardMaterial color="#8a6a4a" flatShading />
        </mesh>
        <mesh position={[1.5, 2.9, -0.6]}>
          <coneGeometry args={[1.05, 2.1, 7]} />
          <meshStandardMaterial color="#5f9478" flatShading />
        </mesh>
        <mesh position={[0, 0.95, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.62, 0.2, 6, 12]} />
          <meshStandardMaterial color="#a9825a" flatShading roughness={1} />
        </mesh>
      </group>
      <Suspense fallback={null}>
        <group ref={rest} visible={false}>
          <Cloud scale={1.5} />
        </group>
        {Array.from({ length: CLOUDS.COUNT }, (_, i) => (
          <group
            key={i}
            ref={(el) => {
              clouds.current[i] = el;
            }}
          >
            <Cloud scale={i % 3 === 2 ? 4 + hash(i) * 2 : 1.6 + hash(i) * 2.4} />
          </group>
        ))}
      </Suspense>
    </>
  );
}

export default function GlideScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 46, near: 0.1, far: 130, position: [6.4, 1, 5.4] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 0.1, -1.5)}
    >
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
