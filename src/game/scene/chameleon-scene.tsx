import { useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CHAMELEON, COLOURS, type ChameleonState, type Pad } from "@/game/sim/chameleon";
import { INK, INKS, RIVER } from "./palette";
import { ReadySignal, SkyLights, hash, makeGrainTexture, useDisposable } from "./shared";
import { FitCamera, ease, useLiveCanvas } from "./live";
import { drawPattern } from "./patterns";

/** Four big pads in two rows, numbered in reading order, so each is easy to read and tap on a phone. */
const PADS = [
  [-1.45, -3.1],
  [1.45, -3.1],
  [-1.45, -0.3],
  [1.45, -0.3],
] as const;
const PAD_SCALE = 1.45;
const FAR_Z = -3.1;
const HOME_Z = 2.7;
const BANK_GAP = 1.5;
type Props = {
  sim: RefObject<ChameleonState | null>;
  step: (dt: number) => void;
  onPick: (choice: number) => void;
};
/** A pad top: the ink's pattern all over, with the colour word on a plate in the same ink. */
function drawPad(c: CanvasRenderingContext2D, pad: Pad | null, number: number) {
  const ink = pad ? INKS[pad.ink] : undefined;
  const twin = pad ? COLOURS[pad.ink] : undefined;
  const word = pad ? COLOURS[pad.word] : undefined;
  if (!pad || !ink || !twin || !word) {
    c.fillStyle = RIVER.leaf;
    c.fillRect(0, 0, 256, 256);
    return;
  }
  drawPattern(c, twin.pattern, ink, 256);
  c.fillStyle = RIVER.plate;
  c.beginPath();
  c.roundRect(14, 74, 228, 108, 30);
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let size = 78;
  do {
    c.font = `900 ${size}px "Plus Jakarta Sans", "DM Sans", sans-serif`;
    size -= 3;
  } while (c.measureText(word.name).width > 204 && size > 26);
  c.fillText(word.name, 128, 131);
  if (number) {
    c.fillStyle = RIVER.plate;
    c.beginPath();
    c.arc(128, 214, 19, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = INK;
    c.font = `800 24px "Plus Jakarta Sans", sans-serif`;
    c.fillText(String(number), 128, 216);
  }
}
function LilyPad({ texture }: { texture: THREE.Texture }) {
  return (
    <>
      <mesh position-y={-0.02}>
        <cylinderGeometry args={[0.9, 0.82, 0.14, 20]} />
        <meshStandardMaterial color={RIVER.leaf} flatShading roughness={0.8} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.06}>
        <circleGeometry args={[0.8, 28]} />
        <meshStandardMaterial map={texture} roughness={0.75} />
      </mesh>
    </>
  );
}
function Chameleon({ skin }: { skin: THREE.MeshStandardMaterial }) {
  return (
    <group position-y={0.34}>
      <mesh scale={[0.4, 0.34, 0.66]} material={skin}>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      <mesh position={[0, 0.16, -0.66]} scale={[0.3, 0.28, 0.36]} material={skin}>
        <sphereGeometry args={[1, 12, 9]} />
      </mesh>
      <mesh position={[0, 0.46, -0.56]} rotation-x={-0.5} material={skin}>
        <coneGeometry args={[0.17, 0.4, 5]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.25, 0.26, -0.78]}>
          <mesh>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color={RIVER.plate} roughness={0.5} />
          </mesh>
          <mesh position={[side * 0.08, 0.02, -0.08]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.08, 0.78]} rotation-y={Math.PI / 2} material={skin}>
        <torusGeometry args={[0.22, 0.09, 8, 14, Math.PI * 1.6]} />
      </mesh>
      {[-1, 1].flatMap((side) =>
        [-0.32, 0.3].map((z) => (
          <mesh
            key={`${side}${z}`}
            position={[side * 0.42, -0.2, z]}
            rotation-z={side * 0.7}
            material={skin}
          >
            <cylinderGeometry args={[0.06, 0.06, 0.4, 6]} />
          </mesh>
        )),
      )}
    </group>
  );
}
function World({ sim, step, onPick }: Props) {
  const grain = useDisposable(() => {
    const t = makeGrainTexture();
    t.repeat.set(10, 10);
    return t;
  });
  const skin = useDisposable(
    () => new THREE.MeshStandardMaterial({ color: RIVER.skin, flatShading: true, roughness: 0.6 }),
  );
  const tops = [
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
    useLiveCanvas(256, 256),
  ];
  const homeTop = useLiveCanvas(256, 256);
  const pads = useRef<(THREE.Group | null)[]>([]);
  const home = useRef<THREE.Group>(null);
  const lizard = useRef<THREE.Group>(null);
  const bank = useRef<THREE.Group>(null);
  const fx = useRef({ age: 1, was: false, bank: -30, finale: 0, on: null as Pad | null });
  const want = useRef(new THREE.Color(RIVER.skin));
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    step(dt);
    const s = sim.current;
    if (!s) return;
    const f = fx.current;
    const time = clock.elapsedTime;
    grain.offset.y = time * 0.02;
    const anim = s.busy > 0 && s.last ? s.last : null;
    const p = anim ? 1 - s.busy / anim.total : 1;
    if (f.was && !anim) {
      f.age = 0;
      if (s.last?.ok) f.on = s.last.row.pads[s.last.choice] ?? null;
    }
    f.was = !!anim;
    f.age = Math.min(1, f.age + dt * 4);
    const row = anim ? anim.row : s.row;
    const done = s.outcome !== "crossing";
    tops.forEach((top, i) => {
      const pad = row.pads[i] ?? null;
      top.paint(`${pad?.word}|${pad?.ink}`, (c) => drawPad(c, pad, i + 1));
    });
    homeTop.paint(`${f.on?.word}|${f.on?.ink}`, (c) => drawPad(c, f.on, 0));
    if (f.on) want.current.set(INKS[f.on.ink] ?? RIVER.skin);
    skin.color.lerp(want.current, 1 - Math.exp(-6 * dt));
    // Chameleon and pads, posed from how far through the hop we are.
    const cx = anim ? (PADS[anim.choice]?.[0] ?? 0) : 0;
    const cz = anim ? (PADS[anim.choice]?.[1] ?? FAR_Z) : FAR_Z;
    const hop = anim ? Math.min(1, p / (anim.ok ? 0.55 : 0.35)) : 0;
    const slide = anim?.ok ? ease((p - 0.55) / 0.45) : 0;
    let lx = cx * ease(hop) * (1 - slide);
    let lz = HOME_Z + (cz - HOME_Z) * ease(hop) * (1 - slide);
    let ly = Math.sin(Math.PI * hop) * 1.5;
    let sink = 0;
    if (anim && !anim.ok) {
      sink = ease((p - 0.35) / 0.3);
      const back = ease((p - 0.65) / 0.35);
      lx = cx * (1 - back);
      lz = cz + (HOME_Z - cz) * back;
      ly = -0.55 * sink * (1 - back) + Math.sin(Math.PI * back) * 0.9 + (hop < 1 ? ly : 0);
    }
    pads.current.forEach((group, i) => {
      if (!group) return;
      const chosen = anim?.choice === i;
      const pop = anim ? 1 : 0.4 + 0.6 * ease(f.age);
      const x = PADS[i]?.[0] ?? 0;
      const z0 = PADS[i]?.[1] ?? FAR_Z;
      let scale = pop * (done ? 0 : 1);
      let y = Math.sin(time * 1.5 + i * 1.3) * 0.04;
      let z = z0;
      let px = x;
      if (anim?.ok) {
        if (chosen) {
          px = x * (1 - slide);
          z = z0 + (HOME_Z - z0) * slide;
          scale = 1 + (1 / PAD_SCALE - 1) * slide;
          // The pad dips as the chameleon lands on it.
          y -= Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.5) / 0.3))) * 0.16;
        } else scale = 1 - slide;
      } else if (anim && chosen) {
        y -= sink * 0.7;
        scale = 1 - ease((p - 0.6) / 0.3);
      }
      group.position.set(px, y, z);
      group.scale.setScalar(Math.max(0.001, scale * PAD_SCALE));
      group.visible = scale > 0.01;
    });
    if (home.current) {
      const away = anim?.ok ? slide : 0;
      home.current.position.set(
        -cx * away,
        Math.sin(time * 1.4) * 0.03,
        HOME_Z + (HOME_Z - cz) * away,
      );
      home.current.scale.setScalar(Math.max(0.001, 1 - away));
    }
    // The far bank draws nearer with every hop.
    const left = Math.max(0, CHAMELEON.HOPS - s.hops - (anim?.ok ? 1 - slide : 0));
    const bankZ = FAR_Z - 2.6 - left * BANK_GAP;
    f.bank += (bankZ - f.bank) * (f.bank < -29 ? 1 : 1 - Math.exp(-6 * dt));
    if (bank.current) bank.current.position.z = f.bank;
    if (s.outcome === "across") {
      f.finale = Math.min(1, f.finale + dt * 1.6);
      const k = ease(f.finale);
      lz = HOME_Z + (f.bank + 1.3 - HOME_Z) * k;
      ly = Math.sin(Math.PI * f.finale) * 1.6 + 0.35 * k;
    } else f.finale = 0;
    if (lizard.current) {
      lizard.current.position.set(lx, ly + Math.sin(time * 1.4) * 0.03, lz);
      lizard.current.rotation.x = anim && hop < 1 ? -0.35 * Math.sin(Math.PI * hop) : 0;
      lizard.current.rotation.z = sink ? Math.sin(time * 30) * 0.12 * (1 - sink) : 0;
    }
  });
  return (
    <>
      <SkyLights near={22} far={60} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.12}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color={RIVER.water} map={grain} roughness={0.3} metalness={0.1} />
      </mesh>
      {/* Near bank */}
      <mesh position={[0, -0.05, 8.2]}>
        <boxGeometry args={[40, 0.5, 6]} />
        <meshStandardMaterial color={RIVER.bank} roughness={1} />
      </mesh>
      {/* Far bank with reeds */}
      <group ref={bank} position={[0, 0, -30]}>
        <mesh position={[0, 0.05, -4]}>
          <boxGeometry args={[60, 0.7, 10]} />
          <meshStandardMaterial color={RIVER.bank} roughness={1} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh
            key={i}
            position={[
              -12 + i * 1.6 + hash(i) * 0.8,
              0.9 + hash(i + 3) * 0.5,
              -0.4 - hash(i + 9) * 2,
            ]}
          >
            <coneGeometry args={[0.16, 1.6 + hash(i + 5), 5]} />
            <meshStandardMaterial color={RIVER.reed} flatShading />
          </mesh>
        ))}
      </group>
      {/* Stray leaves so the river never reads as a flat sheet */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh
          key={i}
          position={[(i % 2 ? 1 : -1) * (5.2 + hash(i) * 4), -0.08, 2 - i * 2.6]}
          rotation-y={hash(i + 4) * 6}
          scale={0.5 + hash(i + 2) * 0.5}
        >
          <cylinderGeometry args={[0.9, 0.8, 0.08, 9]} />
          <meshStandardMaterial color={RIVER.leaf} flatShading roughness={0.9} />
        </mesh>
      ))}
      <group ref={home} position={[0, 0, HOME_Z]}>
        <LilyPad texture={homeTop.texture} />
      </group>
      {PADS.map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0, z]}
          scale={PAD_SCALE}
          ref={(el) => {
            pads.current[i] = el;
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onPick(i);
          }}
        >
          <LilyPad texture={tops[i]?.texture ?? homeTop.texture} />
        </group>
      ))}
      <group ref={lizard} position={[0, 0, HOME_Z]} scale={1.25}>
        <Chameleon skin={skin} />
      </group>
    </>
  );
}
export default function ChameleonScene({ onReady, ...world }: Props & { onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 44, near: 0.1, far: 90, position: [0, 9.5, 7] }}
      gl={{ antialias: true, alpha: true }}
    >
      <FitCamera from={[0, 9.5, 7]} target={[0, 0, -0.5]} width={6.8} />
      <World {...world} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
