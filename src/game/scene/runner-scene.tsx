import { Suspense, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RunnerState } from "@/game/sim/runner";
import climberModel from "@/assets/models/climber.glb.asset.json";
import { GEMS, STONE } from "./palette";
import {
  Cloud,
  GameModel,
  ReadySignal,
  SkyLights,
  hash,
  makeGlowTexture,
  makeGrainTexture,
  makeLabelTexture,
  makeRockGeometry,
  useDisposable,
} from "./shared";

const LANE_WIDTH = 2.3;
const SLAB = { COUNT: 13, SPACING: 5.6 } as const;
const CLOUDS = { COUNT: 10, SPAN: 110, PARALLAX: 0.45 } as const;
const VIEW = 70;
type Props = { sim: RefObject<RunnerState | null>; step: (dt: number) => void };

function World({ sim, step }: Props) {
  const grain = useDisposable(makeGrainTexture);
  const glow = useDisposable(makeGlowTexture);
  const rock = useDisposable(() => makeRockGeometry(4));
  const labels = useDisposable(() => {
    const cache = new Map<string, THREE.CanvasTexture>();
    return {
      get(text: string) {
        let texture = cache.get(text);
        if (!texture) cache.set(text, (texture = makeLabelTexture(text)));
        return texture;
      },
      dispose: () => cache.forEach((t) => t.dispose()),
    };
  });
  const runner = useRef<THREE.Group>(null);
  const slabs = useRef<(THREE.Group | null)[]>([]);
  const clouds = useRef<(THREE.Group | null)[]>([]);
  const gates = useRef<(THREE.Group | null)[]>([]);
  const gems = useRef<(THREE.Mesh | null)[]>([]);
  const tags = useRef<(THREE.Sprite | null)[]>([]);
  const ring = useRef<THREE.Mesh>(null);
  const fx = useRef({ ring: 1, jump: 0, last: 0, answered: 0, stumble: 0 });
  const gemMaterials = useDisposable(() => {
    const list = GEMS.map(
      (color) =>
        new THREE.MeshStandardMaterial({
          color,
          flatShading: false,
          roughness: 0.18,
          metalness: 0.28,
        }),
    );
    return { list, dispose: () => list.forEach((m) => m.dispose()) };
  });
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const time = clock.elapsedTime;
    const f = fx.current;
    if (s.correct > f.last) {
      f.ring = 0;
      f.jump = 0.45;
    } else if (s.answered > f.answered) {
      f.stumble = 0.5;
    }
    f.last = s.correct;
    f.answered = s.answered;
    f.ring = Math.min(1, f.ring + dt * 2.4);
    f.jump = Math.max(0, f.jump - dt);
    f.stumble = Math.max(0, f.stumble - dt);
    // Stone causeway: slabs recycle under the runner, each keeping its own tilt.
    const first = Math.floor(s.z / SLAB.SPACING);
    slabs.current.forEach((slab, i) => {
      if (!slab) return;
      const n = first + i - 1;
      slab.position.set(0, -0.36 + (hash(n) - 0.5) * 0.24, -(n * SLAB.SPACING - s.z));
      slab.rotation.z = (hash(n + 0.3) - 0.5) * 0.07;
    });
    clouds.current.forEach((cloud, i) => {
      if (!cloud) return;
      const side = i % 2 ? 1 : -1;
      const z = (i * (CLOUDS.SPAN / CLOUDS.COUNT) - s.z * CLOUDS.PARALLAX) % CLOUDS.SPAN;
      cloud.position.set(
        side * (7 + hash(i) * 11),
        -3 + hash(i + 9) * 8,
        -((z + CLOUDS.SPAN) % CLOUDS.SPAN) + 12,
      );
    });
    // Gems: one row per gate, one word above each lane.
    gates.current.forEach((group, g) => {
      const gate = s.gates[g];
      if (!group) return;
      const ahead = gate ? gate.z - s.z : 0;
      group.visible = !!gate && ahead < VIEW && ahead > -6;
      if (!gate) return;
      group.position.z = -ahead;
      gate.options.forEach((word, lane) => {
        const gem = gems.current[g * 3 + lane];
        const tag = tags.current[g * 3 + lane];
        const taken = gate.picked !== null;
        const right = lane === gate.answer;
        if (gem) {
          gem.visible = !(taken && right && gate.picked === lane);
          gem.rotation.y = time * 1.6 + lane;
          gem.position.y = 1.05 + Math.sin(time * 2.4 + lane * 2) * 0.12;
          gem.scale.setScalar(taken && right ? 1.35 : taken ? 0.6 : 1);
        }
        if (tag) {
          const map = labels.get(word);
          if (tag.material.map !== map) {
            tag.material.map = map;
            tag.material.needsUpdate = true;
          }
          tag.material.opacity = taken && !right ? 0.35 : 1;
        }
      });
    });
    if (runner.current) {
      const hop = f.jump > 0 ? Math.sin((1 - f.jump / 0.45) * Math.PI) * 0.7 : 0;
      const stumble = f.stumble > 0 ? Math.sin((1 - f.stumble / 0.5) * Math.PI) : 0;
      runner.current.position.set((s.x - 1) * LANE_WIDTH, hop - stumble * 0.18, 1.15);
      runner.current.rotation.z = (s.x - s.lane) * 0.35 + stumble * 0.32;
      runner.current.rotation.x = stumble * 0.28;
    }
    if (ring.current) {
      ring.current.position.x = (s.x - 1) * LANE_WIDTH;
      ring.current.scale.setScalar(0.6 + f.ring * 2.2);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - f.ring) * 0.8;
      (ring.current.material as THREE.MeshBasicMaterial).color.set(f.stumble > 0 ? STONE.wrong : STONE.done);
    }
  });
  return (
    <>
      <SkyLights near={28} far={95} />
      <sprite position={[0, 9, -62]} scale={[34, 34, 1]}>
        <spriteMaterial map={glow} color="#fff3cf" transparent depthWrite={false} fog={false} />
      </sprite>
      {Array.from({ length: SLAB.COUNT }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            slabs.current[i] = el;
          }}
        >
          <mesh geometry={rock} scale={[5.4, 1.9, 3.1]} position-y={-0.34}>
            <meshStandardMaterial color={STONE.rock} map={grain} flatShading roughness={0.95} />
          </mesh>
          <mesh position-y={0.3}>
            <boxGeometry args={[7, 0.16, 4.3]} />
            <meshStandardMaterial color={STONE.tread} map={grain} flatShading roughness={0.85} />
          </mesh>
        </group>
      ))}
      {[0, 1, 2].map((g) => (
        <group
          key={g}
          visible={false}
          ref={(el) => {
            gates.current[g] = el;
          }}
        >
          {[0, 1, 2].map((lane) => (
            <group key={lane} position-x={(lane - 1) * LANE_WIDTH}>
              <mesh
                material={gemMaterials.list[lane]!}
                ref={(el) => {
                  gems.current[g * 3 + lane] = el;
                }}
              >
                <octahedronGeometry args={[0.42, 0]} />
              </mesh>
              <sprite
                position-y={2.15}
                scale={[2.2, 0.69, 1]}
                renderOrder={3}
                ref={(el) => {
                  tags.current[g * 3 + lane] = el;
                }}
              >
                <spriteMaterial transparent depthWrite={false} />
              </sprite>
            </group>
          ))}
        </group>
      ))}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.42}>
        <ringGeometry args={[0.5, 0.62, 28]} />
        <meshBasicMaterial color={STONE.done} transparent opacity={0} depthWrite={false} />
      </mesh>
      <Suspense fallback={null}>
        <group ref={runner}>
          <group rotation-y={Math.PI} position-y={0.37}>
            <GameModel url={climberModel.url} height={1.55} animate animation="walk" />
          </group>
        </group>
      </Suspense>
      <Suspense fallback={null}>
        {Array.from({ length: CLOUDS.COUNT }, (_, i) => (
          <group
            key={i}
            ref={(el) => {
              clouds.current[i] = el;
            }}
          >
            <Cloud scale={2 + hash(i + 3) * 3} />
          </group>
        ))}
      </Suspense>
    </>
  );
}

export default function RunnerScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 46, near: 0.1, far: 120, position: [0, 3.5, 6.6] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 1.4, -8)}
    >
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
