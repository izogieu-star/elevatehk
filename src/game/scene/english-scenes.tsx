import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BeaconState } from "@/game/sim/beacon";
import type { BridgeState } from "@/game/sim/bridge";
import type { CargoState } from "@/game/sim/cargo";
import { CARGO_TYPES, type CargoType } from "@/game/sim/cargo";
import type { RhymeState } from "@/game/sim/rhyme";
import shipModel from "@/assets/models/sailing-ship.glb.asset.json";
import towerModel from "@/assets/models/watchtower.glb.asset.json";
import crateModel from "@/assets/models/word-crate.glb.asset.json";
import bridgeModel from "@/assets/models/bridge-plank.glb.asset.json";
import { Climber, GameModel, ReadySignal, SkyLights, type ClipName } from "./shared";
import { FitCamera, LiveLabel } from "./live";
import { BRIDGE, GEMS, SKY, STONE } from "./palette";

function Frame({ children, onReady, width = 10 }: { children: React.ReactNode; onReady: () => void; width?: number }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ fov: 45, near: 0.1, far: 100, position: [0, 4, 10] }} gl={{ antialias: true, alpha: true }}>
      <FitCamera from={[0, 4, 10]} target={[0, 1.2, 0]} width={width} />
      <SkyLights near={24} far={60} />
      {children}
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
function Water() {
  return <mesh rotation-x={-Math.PI / 2} position-y={-0.35}><planeGeometry args={[80, 80, 1, 1]} /><meshStandardMaterial color="#75aebb" roughness={0.28} metalness={0.08} /></mesh>;
}

type SceneProps<S> = { sim: RefObject<S | null>; step: (dt: number) => void; onReady: () => void };
function BeaconWorld({ sim, step }: Omit<SceneProps<BeaconState>, "onReady">) {
  const ship = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, delta) => {
    step(Math.min(delta, 0.05));
    const s = sim.current;
    if (!s) return;
    const progress = (s.ships + (s.note?.ok ? 0.7 : 0)) / 5;
    if (ship.current) {
      ship.current.position.x = 4.5 - progress * 6;
      ship.current.position.y = -0.1 + Math.sin(clock.elapsedTime * 1.8) * 0.08;
      ship.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.025;
    }
    if (beam.current) {
      beam.current.rotation.y = clock.elapsedTime * 0.75;
      const mat = beam.current.material as THREE.MeshBasicMaterial;
      mat.opacity = s.note && !s.note.ok ? 0.08 + Math.abs(Math.sin(clock.elapsedTime * 18)) * 0.12 : 0.24;
    }
  });
  return <>
    <Water />
    <Suspense fallback={null}>
      <group position={[-3.2, -0.25, 0]}><GameModel url={towerModel.url} height={4.2} /></group>
      <group ref={ship} position={[4.5, 0, 0]} rotation-y={-Math.PI / 2}><GameModel url={shipModel.url} height={1.4} /></group>
    </Suspense>
    <mesh ref={beam} position={[-2.6, 3.25, 0]} rotation-z={-Math.PI / 2}>
      <coneGeometry args={[1.4, 7, 24, 1, true]} />
      <meshBasicMaterial color={STONE.done} transparent opacity={0.24} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <LiveLabel get={() => `${sim.current?.ships ?? 0} ships home`} position={[0, 4.6, 0]} width={2.7} />
  </>;
}
export function BeaconScene(props: SceneProps<BeaconState>) {
  return <Frame onReady={props.onReady}><BeaconWorld sim={props.sim} step={props.step} /></Frame>;
}

function BridgeWorld({ sim, step }: Omit<SceneProps<BridgeState>, "onReady">) {
  const walker = useRef<THREE.Group>(null);
  const planks = useRef<(THREE.Group | null)[]>([]);
  const clip = useRef<ClipName>("walk");
  useFrame((_, delta) => {
    step(Math.min(delta, 0.05));
    const s = sim.current;
    if (walker.current && s) walker.current.position.x = -3.6 + s.bridges * 1.8;
    planks.current.forEach((plank, i) => {
      if (!plank || !s) return;
      plank.visible = i < s.bridges;
      plank.rotation.z = s.note && !s.note.ok && i === s.bridges ? 0.12 : 0;
    });
  });
  return <>
    <Water />
    {Array.from({ length: 4 }, (_, i) => (
      <group key={i} ref={(el) => { planks.current[i] = el; }} visible={false} position={[-2.7 + i * 1.8, 0.1, 0]}>
        <Suspense fallback={null}><GameModel url={bridgeModel.url} height={0.5} /></Suspense>
      </group>
    ))}
    <Suspense fallback={null}><group ref={walker} position={[-3.6, 0.25, 0]}><Climber clip={clip} height={1.3} /></group></Suspense>
    <LiveLabel get={() => `${sim.current?.bridges ?? 0} of 4 spans laid`} position={[0, 3.4, 0]} width={2.8} />
  </>;
}
export function BridgeScene(props: SceneProps<BridgeState>) {
  return <Frame onReady={props.onReady} width={11}><BridgeWorld sim={props.sim} step={props.step} /></Frame>;
}

function CargoWorld({ sim, step }: Omit<SceneProps<CargoState>, "onReady">) {
  const crate = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    step(Math.min(delta, 0.05));
    const s = sim.current;
    if (!crate.current || !s) return;
    const target = s.note?.ok && s.note.part ? CARGO_TYPES.indexOf(s.note.part) - 1 : 0;
    crate.current.position.x += (target * 3.2 - crate.current.position.x) * Math.min(1, delta * 5);
    crate.current.position.y = 0.75 + (s.note?.ok ? Math.sin(clock.elapsedTime * 9) * 0.12 : 0);
    crate.current.rotation.z = s.note && !s.note.ok ? Math.sin(clock.elapsedTime * 24) * 0.12 : 0;
  });
  return <>
    <Water />
    {CARGO_TYPES.map((part: CargoType, i) => (
      <group key={part} position={[(i - 1) * 3.2, -0.05, -1.7]} scale={0.8}>
        <Suspense fallback={null}><GameModel url={shipModel.url} height={1.4} /></Suspense>
        <LiveLabel get={() => `${part.toUpperCase()} · ${sim.current?.loads[part] ?? 0}`} position={[0, 2.1, 0]} width={2.5} />
      </group>
    ))}
    <group ref={crate} position={[0, 0.75, 1.2]}>
      <Suspense fallback={null}><GameModel url={crateModel.url} height={1.25} /></Suspense>
      <LiveLabel get={() => sim.current?.current.word ?? ""} position={[0, 1.8, 0]} width={2.5} />
    </group>
  </>;
}
export function CargoScene(props: SceneProps<CargoState>) {
  return <Frame onReady={props.onReady} width={11}><CargoWorld sim={props.sim} step={props.step} /></Frame>;
}

function RhymeWorld({ sim, step }: Omit<SceneProps<RhymeState>, "onReady">) {
  const balloons = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }, delta) => {
    step(Math.min(delta, 0.05));
    const s = sim.current;
    balloons.current.forEach((balloon, i) => {
      if (!balloon || !s) return;
      balloon.position.y = 1.8 + Math.sin(clock.elapsedTime * 1.8 + i) * 0.14;
      balloon.rotation.z = s.note && !s.note.ok ? Math.sin(clock.elapsedTime * 18 + i) * 0.12 : 0;
      const right = s.note?.ok && i === s.question.answer;
      balloon.scale.setScalar(right ? Math.max(0.01, s.wait / 0.7) : 1);
    });
  });
  return <>
    <mesh position={[0, -0.2, -2]} scale={[2.3, 0.35, 1]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color={SKY.light} roughness={0.85} /></mesh>
    {Array.from({ length: 3 }, (_, i) => (
      <group key={i} ref={(el) => { balloons.current[i] = el; }} position={[(i - 1) * 3, 1.8, 0]}>
        <mesh scale={[0.9, 1.15, 0.9]}><sphereGeometry args={[0.8, 24, 18]} /><meshStandardMaterial color={GEMS[i % GEMS.length]!} roughness={0.3} metalness={0.05} /></mesh>
        <mesh position-y={-1.15}><cylinderGeometry args={[0.012, 0.012, 1.2, 5]} /><meshStandardMaterial color={BRIDGE.rope} /></mesh>
        <LiveLabel get={() => sim.current?.question.options[i]?.word ?? ""} position={[0, 0, 0.8]} width={2.1} crisp />
      </group>
    ))}
    <LiveLabel get={() => `${sim.current?.popped ?? 0} of 8 sound-balloons`} position={[0, 4.3, 0]} width={2.9} />
  </>;
}
export function RhymeScene(props: SceneProps<RhymeState>) {
  return <Frame onReady={props.onReady} width={10}><RhymeWorld sim={props.sim} step={props.step} /></Frame>;
}
