import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PATH_LENGTH, SPIRAL, STONE_COUNT, stonePosition } from "@/lib/quest-path";
import { feedback } from "@/lib/feedback";
import { CLIMB, STONE } from "./palette";
import {
  Climber,
  Cloud,
  ReadySignal,
  SkyLights,
  hash,
  makeGlowTexture,
  makeGrainTexture,
  makeLabelTexture,
  makeRockGeometry,
  reducedMotion,
  wantShadows,
  useDisposable,
  type ClipName,
} from "./shared";

const HOP_TIME = 0.8;
const HOP_HEIGHT = 0.95;
const HOP_PAUSE = 0.55;
/** How a hop bends the figure: crouch, stretch in the air, squash on landing, lean into the leap. */
const JUMP = { CROUCH_TIME: 0.3, LAND_TIME: 0.24, CROUCH: 0.2, STRETCH: 0.14, SQUASH: 0.22, LEAN: 0.3 } as const;
const CAMERA = {
  RADIUS: 9.6,
  HEIGHT: 2.4,
  LEAD: 0.08,
  AIM: 0.82,
  AIM_UP: 1.7,
  FOLLOW: 3.2,
} as const;
const TOP = 0.45;
const stones = Array.from({ length: STONE_COUNT }, (_, i) => stonePosition(i));
const clouds = Array.from({ length: 9 }, (_, i) => ({
  angle: hash(i + 1) * Math.PI * 2,
  // Kept well outside the camera's orbit, so a drifting cloud never covers the climber.
  radius: CAMERA.RADIUS + 4 + hash(i + 20) * 6,
  y: -2 + hash(i + 40) * (STONE_COUNT * SPIRAL.RISE + 3),
  scale: 1.2 + hash(i + 60) * 1.8,
  speed: 0.015 + hash(i + 80) * 0.03,
}));
type Props = {
  /** Stones climbed so far. */
  position: number;
  /** The stone the figure should stand on: `position`, or lower when a past stone is revisited. */
  stand: number;
  from: number;
  onArrive: (stone: number) => void;
  onSelect?: (step: number) => void;
};

function World({ position, stand, from, onArrive, onSelect }: Props) {
  const still = useMemo(reducedMotion, []);
  const shadows = useMemo(wantShadows, []);
  const grain = useDisposable(makeGrainTexture);
  const glow = useDisposable(makeGlowTexture);
  const rocks = useDisposable(() => {
    const list = [0, 1, 2].map(makeRockGeometry);
    return { list, dispose: () => list.forEach((g) => g.dispose()) };
  });
  const labels = useDisposable(() => {
    const list = Array.from({ length: PATH_LENGTH }, (_, i) => makeLabelTexture(String(i + 1)));
    return { list, dispose: () => list.forEach((t) => t.dispose()) };
  });
  const clip = useRef<ClipName>("idle");
  const figure = useRef<THREE.Group>(null);
  // The body inside the figure: squashed, stretched and tilted so a hop reads as a real jump.
  const body = useRef<THREE.Group>(null);
  // The shadow sun keeps its small, crisp map centred on this point.
  const focus = useRef<THREE.Vector3>(new THREE.Vector3());
  const stoneRefs = useRef<(THREE.Group | null)[]>([]);
  const treadRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const cloudRefs = useRef<(THREE.Group | null)[]>([]);
  const state = useRef({
    at: Math.min(from, position),
    top: Math.min(from, position),
    dir: 1,
    t: 0,
    wait: HOP_PAUSE,
    hopping: false,
    land: 0,
    look: new THREE.Vector3(),
    started: false,
  });
  const target = useRef(stand);
  target.current = Math.min(stand, position);
  const reach = useRef(position);
  reach.current = position;
  const colors = useMemo(
    () => ({
      done: new THREE.Color(STONE.done),
      current: new THREE.Color(STONE.current),
      tread: new THREE.Color(STONE.tread),
      locked: new THREE.Color(STONE.locked),
    }),
    [],
  );
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    const time = still ? 0 : clock.elapsedTime;
    const bob = (i: number) => Math.sin(time * 0.9 + i * 1.7) * 0.07;
    // 1. Climb
    if (still && s.at !== target.current) {
      s.at = target.current;
      s.hopping = false;
      onArrive(s.at);
    }
    const far = Math.abs(target.current - s.at) > 2;
    if (!s.hopping && s.at !== target.current) {
      s.wait -= dt * (far ? 3 : 1);
      if (s.wait <= 0) {
        s.hopping = true;
        s.dir = target.current > s.at ? 1 : -1;
        s.t = 0;
        clip.current = far ? "walk" : "jump";
        feedback("step");
      }
    } else if (s.hopping) {
      // Long trips up or down the stairs are taken at a skip.
      s.t += dt / (far ? HOP_TIME * 0.45 : HOP_TIME);
      if (s.t >= 1) {
        s.at += s.dir;
        s.hopping = false;
        s.wait = JUMP.CROUCH_TIME;
        s.land = JUMP.LAND_TIME;
        clip.current = "idle";
        feedback("land");
        if (s.at === target.current) onArrive(s.at);
      }
    }
    s.top = Math.min(reach.current, Math.max(s.top, s.at));
    // 2. Stones
    stoneRefs.current.forEach((group, i) => {
      const home = stones[i];
      if (group && home) group.position.y = home.y + bob(i);
    });
    treadRefs.current.forEach((material, i) => {
      if (!material) return;
      const color =
        i > PATH_LENGTH
          ? colors.locked
          : i > 0 && i <= s.top
            ? colors.done
            : i === s.top + 1
              ? colors.current
              : colors.tread;
      material.color.lerp(color, 1 - Math.exp(-6 * dt));
      material.emissiveIntensity =
        i === s.top + 1 && i <= PATH_LENGTH ? 0.25 + Math.sin(time * 3) * 0.15 : 0;
    });
    // 3. Figure
    const a = stones[s.at];
    const b = stones[Math.max(0, Math.min(s.at + (s.hopping ? s.dir : 1), STONE_COUNT - 1))];
    if (!a || !b || !figure.current) return;
    const bi = s.at + (s.hopping ? s.dir : 1);
    const k = s.hopping ? s.t * s.t * (3 - 2 * s.t) : 0;
    const fx = a.x + (b.x - a.x) * k;
    const fz = a.z + (b.z - a.z) * k;
    const fy =
      a.y + bob(s.at) + (b.y + bob(bi) - a.y - bob(s.at)) * k + Math.sin(Math.PI * k) * HOP_HEIGHT;
    figure.current.position.set(fx, fy + TOP, fz);
    figure.current.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    focus.current.set(fx, fy, fz);
    // Crouch before take-off, stretch and lean in the air, squash on landing.
    s.land = Math.max(0, s.land - dt);
    if (body.current && !still) {
      const crouch =
        !s.hopping && s.at !== target.current && !far
          ? Math.min(1, Math.max(0, 1 - s.wait / JUMP.CROUCH_TIME))
          : 0;
      const air = s.hopping ? Math.sin(Math.PI * k) : 0;
      const squash = s.hopping ? 0 : s.land / JUMP.LAND_TIME;
      const tall = 1 - JUMP.CROUCH * crouch - JUMP.SQUASH * squash + JUMP.STRETCH * air;
      const wide = 1 / Math.sqrt(tall);
      body.current.scale.set(wide, tall, wide);
      body.current.rotation.x = s.hopping ? JUMP.LEAN * Math.cos(Math.PI * k) : JUMP.LEAN * 0.6 * crouch;
    }
    // 4. Clouds drift round the stairs at different depths
    cloudRefs.current.forEach((group, i) => {
      const c = clouds[i];
      if (!group || !c) return;
      const angle = c.angle + time * c.speed;
      group.position.set(Math.cos(angle) * c.radius, c.y, Math.sin(angle) * c.radius);
      group.rotation.y = -angle;
    });
    // 5. Camera follows from outside the spiral, looking up the stairs
    const angle = Math.atan2(fz, fx) - CAMERA.LEAD;
    const want = new THREE.Vector3(
      Math.cos(angle) * CAMERA.RADIUS,
      fy + CAMERA.HEIGHT,
      Math.sin(angle) * CAMERA.RADIUS,
    );
    const look = new THREE.Vector3(fx * CAMERA.AIM, fy + CAMERA.AIM_UP, fz * CAMERA.AIM);
    const ease = s.started ? 1 - Math.exp(-CAMERA.FOLLOW * dt) : 1;
    s.started = true;
    camera.position.lerp(want, ease);
    s.look.lerp(look, ease);
    camera.lookAt(s.look);
  });
  const summit = (STONE_COUNT + 1.5) * SPIRAL.RISE;
  return (
    <>
      <SkyLights shadows={shadows} focus={focus} />
      {/* Layered light: a warm rim from behind the sun and a cool fill from the sea side. */}
      <directionalLight position={[-6, 8, -4]} intensity={0.55} color={CLIMB.rim} />
      <directionalLight position={[6, 3, 6]} intensity={0.35} color={CLIMB.fill} />
      {/* Mist bands drift between camera and stairs, thickening with height. */}
      {Array.from({ length: 4 }, (_, i) => {
        const y = SPIRAL.RISE * (4 + i * 5);
        return (
          <mesh key={`mist-${i}`} position={[0, y, 0]} renderOrder={1}>
            <sphereGeometry args={[14 + i * 2, 20, 12]} />
            <meshBasicMaterial
              color={CLIMB.mist}
              transparent
              opacity={0.05 + i * 0.015}
              depthWrite={false}
            />
          </mesh>
        );
      })}
      {stones.map((p, i) => (
        <group
          key={i}
          ref={(el) => {
            stoneRefs.current[i] = el;
          }}
          position={[p.x, p.y, p.z]}
          rotation-y={-p.angle + hash(i) * 0.6}
          {...(onSelect && i >= 1 && i <= Math.min(position + 1, PATH_LENGTH)
            ? {
                onPointerDown: (e: { stopPropagation: () => void }) => {
                  e.stopPropagation();
                  onSelect(i - 1);
                },
                onPointerOver: () => (document.body.style.cursor = "pointer"),
                onPointerOut: () => (document.body.style.cursor = ""),
              }
            : {})}
        >
          <mesh geometry={rocks.list[i % 3]!} scale={[1.3, 0.95, 1.3]} receiveShadow>
            <meshStandardMaterial
              color={i > PATH_LENGTH ? STONE.locked : STONE.rock}
              map={grain}
              flatShading
              roughness={0.95}
              transparent={i > PATH_LENGTH}
              opacity={i > PATH_LENGTH ? Math.max(0.25, 1 - (i - PATH_LENGTH) * 0.2) : 1}
            />
          </mesh>
          <mesh position-y={0.36} receiveShadow>
            <cylinderGeometry args={[1.08, 1.2, 0.16, 9]} />
            <meshStandardMaterial
              ref={(el) => {
                treadRefs.current[i] = el;
              }}
              color={STONE.tread}
              emissive={STONE.current}
              emissiveIntensity={0}
              map={grain}
              flatShading
              roughness={0.8}
              transparent={i > PATH_LENGTH}
              opacity={i > PATH_LENGTH ? Math.max(0.25, 1 - (i - PATH_LENGTH) * 0.2) : 1}
            />
          </mesh>
        </group>
      ))}
      {Array.from({ length: PATH_LENGTH }, (_, i) => {
        const p = stonePosition(i + 1);
        const texture = labels.list[i];
        return texture ? (
          <sprite
            key={i}
            position={[p.x * 1.42, p.y + 0.2, p.z * 1.42]}
            scale={[0.5, 0.34, 1]}
            renderOrder={2}
          >
            <spriteMaterial map={texture} depthWrite={false} />
          </sprite>
        ) : null;
      })}
      {/* The heavens: a soft sun above the last stone and a shaft of light down the middle. */}
      <sprite position={[0, summit + 1.5, 0]} scale={[13, 13, 1]}>
        <spriteMaterial
          map={glow}
          color="#fff3cf"
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </sprite>
      <mesh position={[0, summit / 2, 0]}>
        <cylinderGeometry args={[1.5, 0.5, summit + 6, 20, 1, true]} />
        <meshBasicMaterial
          color="#fff3cf"
          transparent
          opacity={0.13}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>
      <Suspense fallback={null}>
        <group ref={figure}>
          <group ref={body}>
            <Climber clip={clip} height={1.25} castShadow={shadows} />
          </group>
          <mesh rotation-x={-Math.PI / 2} position-y={0.01}>
            <circleGeometry args={[0.42, 20]} />
            <meshBasicMaterial color="#22403a" transparent opacity={0.14} depthWrite={false} />
          </mesh>
        </group>
      </Suspense>
      <Suspense fallback={null}>
        {clouds.map((c, i) => (
          <group
            key={i}
            ref={(el) => {
              cloudRefs.current[i] = el;
            }}
          >
            <Cloud scale={c.scale} />
          </group>
        ))}
      </Suspense>
    </>
  );
}

export default function StaircaseScene(props: Props & { onReady: () => void }) {
  const { onReady, ...world } = props;
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 42, near: 0.1, far: 80, position: [10, 3, 0] }}
      gl={{ antialias: true, alpha: true }}
      shadows={useMemo(wantShadows, [])}
    >
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
