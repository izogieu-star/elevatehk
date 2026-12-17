import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneModel } from "three/examples/jsm/utils/SkeletonUtils.js";
import climberModel from "@/assets/models/climber.glb.asset.json";
import cloudModel from "@/assets/models/cloud.glb.asset.json";
import { FIGURE, INK, SKY } from "./palette";

useGLTF.preload(climberModel.url);
useGLTF.preload(cloudModel.url);

export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/**
 * True when the device can afford real-time shadows: no reduced-motion preference and a
 * phone with a few cores and enough memory. Weak devices keep the flat, cheap look.
 */
export function wantShadows() {
  if (reducedMotion()) return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = navigator.hardwareConcurrency ?? 4;
  return cores >= 4 && (nav.deviceMemory ?? 4) >= 4;
}
/** Scale a model to a height, centre it and put its feet at y = 0. */
function normalize(object: THREE.Object3D, height: number) {
  const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
  object.scale.setScalar(height / (size.y || 1));
  const box = new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  object.position.x -= centre.x;
  object.position.z -= centre.z;
  object.position.y -= box.min.y;
  return object;
}
/**
 * Gives the learner figure a human head in place of its antenna. The head hangs from the
 * antenna's joint, so it nods and turns with the model's own animations.
 */
const HEAD_SCALE = 1.18;
function addHead(model: THREE.Object3D) {
  const joint = model.getObjectByName("antenna");
  if (!(joint instanceof THREE.Mesh)) return model;
  joint.geometry = new THREE.BufferGeometry();
  const mat = (color: string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
  const skin = mat(FIGURE.skin);
  const hair = mat(FIGURE.hair, 0.9);
  const eye = mat(FIGURE.eye, 0.4);
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    joint.add(mesh);
    return mesh;
  };
  part(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 12), skin, 0, 0.03, 0);
  part(new THREE.SphereGeometry(0.25, 24, 18), skin, 0, 0.3, 0).scale.set(1, 1.04, 0.96);
  // Hair: a cap over the top and back, with a short fringe.
  const cap = part(new THREE.SphereGeometry(0.265, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 0.32, -0.02);
  cap.rotation.x = -0.35;
  part(new THREE.SphereGeometry(0.1, 12, 10), hair, 0.07, 0.5, 0.15).scale.set(1.6, 0.6, 0.9);
  for (const side of [-1, 1]) {
    part(new THREE.SphereGeometry(0.035, 12, 10), eye, side * 0.09, 0.32, 0.225);
    part(new THREE.SphereGeometry(0.05, 10, 8), skin, side * 0.25, 0.29, 0).scale.set(0.5, 1, 0.8);
    part(new THREE.SphereGeometry(0.04, 10, 8), mat(FIGURE.cheek), side * 0.15, 0.23, 0.19).scale.set(1, 0.6, 0.4);
  }
  part(new THREE.SphereGeometry(0.03, 10, 8), skin, 0, 0.27, 0.25);
  const smile = part(new THREE.TorusGeometry(0.055, 0.012, 6, 14, Math.PI), eye, 0, 0.21, 0.225);
  smile.rotation.z = Math.PI;
  // A touch larger than life, so the head reads clearly on the small figure.
  for (const child of joint.children) {
    child.position.multiplyScalar(HEAD_SCALE);
    child.scale.multiplyScalar(HEAD_SCALE);
  }
  return model;
}
export type ClipName = "idle" | "walk" | "jump";
/** A normalised CC0 model. Its own first animation plays when one is supplied. */
export function GameModel({ url, height = 1, animate = false, animation, color }: { url: string; height?: number; animate?: boolean; animation?: string; color?: string }) {
  const { scene, animations } = useGLTF(url);
  const group = useRef<THREE.Group>(null);
  const model = useMemo(() => {
    const raw = cloneModel(scene);
    const copy = normalize(url === climberModel.url ? addHead(raw) : raw, height);
    if (color) copy.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const source = (Array.isArray(child.material) ? child.material[0] : child.material) as THREE.MeshStandardMaterial;
        const material = source.clone();
        material.color.set(color);
        material.roughness = 0.78;
        child.material = material;
      }
    });
    return copy;
  }, [scene, height, color]);
  const { actions, names } = useAnimations(animations, group);
  useEffect(() => {
    const name = (animation && names.includes(animation)) ? animation : names[0];
    if (!animate || !name) return;
    actions[name]?.reset().fadeIn(0.15).play();
    return () => { actions[name]?.fadeOut(0.1); };
  }, [actions, animate, animation, names]);
  return <group ref={group}><primitive object={model} /></group>;
}
/**
 * The learner's figure. `clip` is read every frame so callers switch it without re-rendering.
 * `castShadow` marks every part of the model as a shadow caster, for scenes with real shadows.
 */
export function Climber({
  clip,
  height = 1,
  castShadow = false,
}: {
  clip: RefObject<ClipName>;
  height?: number;
  castShadow?: boolean;
}) {
  const { scene, animations } = useGLTF(climberModel.url);
  const model = useMemo(() => {
    const copy = normalize(addHead(cloneModel(scene)), height);
    if (castShadow)
      copy.traverse((child) => {
        if (child instanceof THREE.Mesh) child.castShadow = true;
      });
    return copy;
  }, [scene, height, castShadow]);
  const group = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(animations, group);
  const playing = useRef("");
  useFrame(() => {
    const want = names.includes(clip.current) ? clip.current : names[0];
    if (!want || want === playing.current) return;
    actions[playing.current]?.fadeOut(0.15);
    actions[want]?.reset().fadeIn(0.15).play();
    playing.current = want;
  });
  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
// One soft white material shared by every cloud, kept for the life of the page.
let cloudMaterial: THREE.MeshStandardMaterial | undefined;
export function Cloud({ scale = 1 }: { scale?: number }) {
  const { scene } = useGLTF(cloudModel.url);
  const model = useMemo(() => {
    const material = (cloudMaterial ??= new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#ffffff",
      emissiveIntensity: 0.5,
      roughness: 1,
    }));
    const copy = normalize(cloneModel(scene), 1);
    copy.traverse((child) => {
      if (child instanceof THREE.Mesh) child.material = material;
    });
    return copy;
  }, [scene]);
  return (
    <group scale={scale}>
      <primitive object={model} />
    </group>
  );
}
/** A floating boulder: flat on top, tapering to a point underneath. Radius about 1. */
export function makeRockGeometry(seed: number) {
  const geometry = new THREE.DodecahedronGeometry(1, 1);
  const p = geometry.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Same bump for every copy of a corner, so the faces stay joined.
    const key = Math.round(v.x * 50) + Math.round(v.y * 50) * 131 + Math.round(v.z * 50) * 1009;
    v.multiplyScalar(1 + (hash(key + seed * 17) - 0.5) * 0.3);
    if (v.y > 0.2) v.y = 0.2 + (v.y - 0.2) * 0.12;
    else {
      const taper = 1 - Math.min(1, (0.2 - v.y) / 1.3) * 0.72;
      v.x *= taper;
      v.z *= taper;
      v.y = 0.2 + (v.y - 0.2) * 1.25;
    }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
/** Speckled grain so stone never reads as flat colour. */
export function makeGrainTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  if (c) {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const shade = 205 + Math.floor(hash(i * 3.1) * 45);
      c.fillStyle = `rgb(${shade},${shade},${shade})`;
      const size = 1 + hash(i * 7.7) * 3;
      c.fillRect(hash(i) * 128, hash(i + 0.5) * 128, size, size);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
export function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  if (c) {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** A rounded white label with dark text, for sprites. The font shrinks to fit long words. */
export function makeLabelTexture(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const c = canvas.getContext("2d");
  if (c) {
    c.fillStyle = "rgba(255,255,255,0.96)";
    c.beginPath();
    c.roundRect(6, 6, 500, 148, 60);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.stroke();
    let size = 76;
    do {
      c.font = `700 ${size}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
      size -= 4;
    } while (c.measureText(text).width > 440 && size > 28);
    c.fillStyle = INK;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, 256, 84);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
/** Textures and geometries made in code are not freed by the renderer; free them on unmount. */
export function useDisposable<T extends { dispose: () => void }>(make: () => T) {
  const value = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => value.dispose(), [value]);
  return value;
}
export function SkyLights({
  near = 16,
  far = 46,
  shadows = false,
  focus,
}: {
  near?: number;
  far?: number;
  /** Real shadows for the staircase; other scenes keep their flat, cheap look. */
  shadows?: boolean;
  /** When set, the shadow-casting sun tracks this point, so its small shadow map stays crisp. */
  focus?: RefObject<THREE.Vector3 | null>;
}) {
  const sun = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const target = focus?.current;
    if (shadows && target && sun.current) {
      sun.current.position.set(target.x + 4, target.y + 12, target.z + 5);
      sun.current.target.position.copy(target);
      sun.current.target.updateMatrixWorld();
    }
  });
  return (
    <>
      <fog attach="fog" args={[SKY.fog, near, far]} />
      <hemisphereLight args={[SKY.light, SKY.ground, 1.1]} />
      <directionalLight
        ref={sun}
        position={[4, 12, 5]}
        intensity={1.7}
        color={SKY.sun}
        castShadow={shadows}
        {...(shadows
          ? {
              "shadow-mapSize": [1024, 1024] as [number, number],
              "shadow-camera-left": -5,
              "shadow-camera-right": 5,
              "shadow-camera-top": 6,
              "shadow-camera-bottom": -4,
              "shadow-camera-near": 1,
              "shadow-camera-far": 40,
              "shadow-bias": -0.0004,
            }
          : {})}
      />
      <Environment>
        <Lightformer intensity={2} position={[0, 6, 0]} scale={[12, 12, 1]} />
        <Lightformer
          intensity={1}
          color="#9cc8c0"
          position={[-6, 1, -1]}
          rotation-y={Math.PI / 2}
          scale={[20, 2, 1]}
        />
      </Environment>
    </>
  );
}
/** Marks the wrapper once a real frame has drawn, so checks can wait for the scene. */
export function ReadySignal({ onReady }: { onReady: () => void }) {
  const sent = useRef(false);
  const setDpr = useThree((state) => state.setDpr);
  useFrame(() => {
    if (sent.current) return;
    sent.current = true;
    onReady();
  });
  return (
    <PerformanceMonitor
      flipflops={3}
      onDecline={() => setDpr(1)}
      onFallback={() => setDpr(0.85)}
      onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, wantShadows() ? 1.75 : 1.25))}
    />
  );
}
