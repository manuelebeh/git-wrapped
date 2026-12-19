"use client";

import { Environment, Lightformer, Line } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { type Group, MeshPhysicalMaterial } from "three";
import { type BaseKind, solid } from "./geometry";
import {
  PALETTES,
  type Palette,
  SCENES,
  type SceneItem,
  type SceneName,
  type SceneWire,
} from "./scenes";

// The WebGL canvas behind Universe3D (docs/design.md §5). One canvas per place on the page;
// changing `scene` keeps the canvas and plays the new composition's entrance. Time only runs
// while `playing`: paused, it stops where it is; with reduced motion, shapes stand still in
// their final pose. No HDR file: the reflections come from light panels built in the scene
// (the CSP allows no outside fetch).

const ENTER = 1.1;
const TAU = Math.PI * 2;

export default function SceneCanvas({
  scene,
  playing,
  reduced,
  excited = false,
  snapshot = false,
  onReady,
}: {
  scene: SceneName;
  playing: boolean;
  reduced: boolean;
  /** Spin faster (a hovered bento card). */
  excited?: boolean;
  /** Keep the drawing buffer so the intro lens can copy this canvas. */
  snapshot?: boolean;
  /** The canvas exists: the placeholder can give way. */
  onReady?: () => void;
}) {
  return (
    <Canvas
      dpr={snapshot ? [1, 2] : [1, 1.75]}
      // Layout size, not the on-screen box: the story frame can mount scaled (intro, push).
      resize={{ offsetSize: true }}
      frameloop={playing && !reduced ? "always" : "demand"}
      camera={{ position: [0, 0, 10], fov: 30, near: 0.1, far: 40 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: snapshot,
      }}
      onCreated={({ gl }) => {
        if (snapshot) gl.domElement.dataset.lensLayer = "solids";
        onReady?.();
      }}
      style={{ pointerEvents: "none" }}
    >
      <Lights />
      <Composition
        key={scene}
        name={scene}
        playing={playing}
        reduced={reduced}
        excited={excited}
      />
    </Canvas>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[-4, 6, 6]} intensity={2.2} />
      <directionalLight position={[5, 2, 4]} intensity={0.9} color="#c8d4ff" />
      <pointLight position={[4, -3, 3]} intensity={18} color="#8a6bff" />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          position={[0, 5, 2]}
          scale={[12, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#8a6bff"
          position={[-6, 0, 1]}
          rotation-y={Math.PI / 2}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#3ee0ff"
          position={[6, -1, 1]}
          rotation-y={-Math.PI / 2}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.5}
          color="#ff4d9a"
          position={[0, -4, 4]}
          scale={4}
        />
      </Environment>
    </>
  );
}

/** The canvas's measures: half width and half height at z = 0, and the size unit. */
function useFrameUnits() {
  const viewport = useThree((state) => state.viewport);
  const w = viewport.width / 2;
  const h = viewport.height / 2;
  // Tall or wide canvases (story, hero): a share of the story width the canvas would have at
  // 9:16, big on purpose, so solids fill the edges and run off the frame like the posters.
  // Square-ish boxes (persona, bento): a share of the box itself.
  const ratio = viewport.width / viewport.height;
  const unit =
    ratio > 0.75 && ratio < 1.4
      ? Math.min(viewport.width, viewport.height) / 3.2
      : Math.min(viewport.width, (viewport.height * 9) / 16) / 2.5;
  return { w, h, unit };
}

/** The composition's clocks: `t` drives the entrance and the float, `spin` the spins. */
interface Clock {
  t: number;
  spin: number;
}

function Composition({
  name,
  playing,
  reduced,
  excited,
}: {
  name: SceneName;
  playing: boolean;
  reduced: boolean;
  excited: boolean;
}) {
  const scene = SCENES[name];
  const time = useRef<Clock>({ t: reduced ? 10 : 0, spin: 0 });
  const speed = useRef(1);
  const root = useRef<Group>(null);
  const lean = usePointerLean(reduced);
  const invalidate = useThree((state) => state.invalidate);

  // Switching the frame loop back on needs a first frame to start it.
  useEffect(() => {
    if (reduced) time.current.t = 10;
    if (playing || reduced) invalidate();
  }, [playing, reduced, invalidate]);

  useFrame((_, delta) => {
    if (playing && !reduced) {
      const step = Math.min(delta, 0.05);
      speed.current += ((excited ? 5 : 1) - speed.current) * 0.08;
      time.current.t += step;
      time.current.spin += step * speed.current;
    }
    const group = root.current;
    if (!group) return;
    group.rotation.y += (lean.current[0] * 0.06 - group.rotation.y) * 0.04;
    group.rotation.x += (lean.current[1] * 0.04 - group.rotation.x) * 0.04;
  });

  return (
    <group ref={root}>
      {scene.items.map((item, index) => (
        <Item
          // biome-ignore lint/suspicious/noArrayIndexKey: a scene's items never move
          key={index}
          item={item}
          index={index}
          time={time}
          lean={lean}
          reduced={reduced}
          burst={scene.enter === "burst"}
        />
      ))}
      {scene.wires?.map((wire, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a scene's wires never move
        <Wire key={index} wire={wire} time={time} />
      ))}
    </group>
  );
}

function Item({
  item,
  index,
  time,
  lean,
  reduced,
  burst,
}: {
  item: SceneItem;
  index: number;
  time: RefObject<Clock>;
  lean: RefObject<[number, number]>;
  reduced: boolean;
  burst: boolean;
}) {
  const { w, h, unit } = useFrameUnits();
  const group = useRef<Group>(null);
  const smooth = useRef<[number, number]>([0, 0]);
  const [x, y, z = 0] = item.at;
  const base = { x: x * w, y: y * h, z: z * unit };
  const turn = item.turn ?? [0, 0, 0];
  const delay = index * 0.08;
  const phase = index * 1.7;
  // Each asset gets its own damping speed, parallax direction, and depth weight.
  const easeRate = 2.4 + (index % 4) * 1.1;
  const depth = 1 + z * 0.45;
  const dirX =
    (index % 2 === 0 ? 1 : -0.65) * depth * (0.14 + (index % 3) * 0.05);
  const dirY =
    (index % 3 === 0 ? -0.7 : 1) * depth * (0.12 + ((index + 1) % 3) * 0.05);
  const radius = Math.max(w, h) * 0.55;

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    const { t, spin } = time.current;
    const enter = easeOut(clamp((t - delay) / ENTER));
    const float = Math.sin(t * 0.9 + phase) * 0.05 * unit;

    const step = Math.min(delta, 0.05);
    const k = reduced ? 1 : 1 - Math.exp(-easeRate * step);
    const targetX = reduced ? 0 : lean.current[0];
    const targetY = reduced ? 0 : lean.current[1];
    smooth.current[0] += (targetX - smooth.current[0]) * k;
    smooth.current[1] += (targetY - smooth.current[1]) * k;

    const px = smooth.current[0];
    const py = -smooth.current[1];
    const vx = base.x - px * w;
    const vy = base.y - py * h;
    const d2 = vx * vx + vy * vy;
    const dist = Math.sqrt(d2) || 1;
    const influence = reduced ? 0 : Math.exp(-d2 / (radius * radius + 1e-4));

    const offX =
      (px * dirX * unit + (vx / dist) * influence * 0.28 * unit) * enter;
    const offY =
      (py * dirY * unit + (vy / dist) * influence * 0.28 * unit) * enter;
    const tiltX = reduced
      ? 0
      : (-py * (0.16 + (index % 3) * 0.07) - (vy / dist) * influence * 0.25) *
        enter;
    const tiltY = reduced
      ? 0
      : (px * (0.2 + (index % 2) * 0.09) + (vx / dist) * influence * 0.25) *
        enter;

    if (burst) {
      // Out of the centre, like a burst that settles.
      node.position.set(
        base.x * enter + offX,
        base.y * enter + float * enter + offY,
        base.z,
      );
    } else {
      node.position.set(
        base.x + offX,
        base.y - (1 - enter) * 0.9 * unit + float * enter + offY,
        base.z,
      );
    }
    node.scale.setScalar(
      Math.max(item.size * unit * (0.4 + 0.6 * enter), 1e-3),
    );
    node.rotation.set(
      turn[0] * TAU + (1 - enter) * 0.6 + tiltX,
      turn[1] * TAU + ((item.spin ?? 0.15) * spin * TAU) / 10 + tiltY,
      turn[2] * TAU,
    );
    node.visible = enter > 0;
  });

  return (
    <group ref={group}>
      {item.kind === "stack" ? (
        <Stack item={item} />
      ) : (
        <Solid kind={item.kind} palette={item.palette} glass={item.glass} />
      )}
    </group>
  );
}

function Stack({ item }: { item: SceneItem }) {
  const layers = item.layers ?? 4;
  const kind: BaseKind = item.round ? "disc" : "pill";
  const step = item.round ? 0.22 : 0.2;
  return (
    <group position-y={-((layers - 1) * step) / 2}>
      {Array.from({ length: layers }, (_, i) => {
        // Each layer takes a palette of its own, cycling from the item's palette.
        const palette =
          STACK_CYCLE[(PALETTE_INDEX[item.palette] + i) % STACK_CYCLE.length];
        return (
          <group
            // biome-ignore lint/suspicious/noArrayIndexKey: layers never move
            key={i}
            position-y={i * step}
            rotation-x={-Math.PI / 2}
            scale={1 - i * 0.06}
          >
            <Solid kind={kind} palette={palette} axis={0} />
          </group>
        );
      })}
    </group>
  );
}

const STACK_CYCLE: Palette[] = [
  "magenta",
  "candy",
  "violet",
  "ocean",
  "aurora",
  "lime",
  "sunset",
  "ember",
];
const PALETTE_INDEX: Record<Palette, number> = {
  magenta: 0,
  candy: 1,
  violet: 2,
  ocean: 3,
  aurora: 4,
  lime: 5,
  sunset: 6,
  ember: 7,
  chrome: 2,
};

function Solid({
  kind,
  palette,
  glass = false,
  axis = 1,
}: {
  kind: BaseKind;
  palette: Palette;
  glass?: boolean;
  axis?: number;
}) {
  const geometry = solid(kind, palette, axis);
  const material = glass ? glassMaterial(palette) : paintMaterial();
  return <mesh geometry={geometry} material={material} />;
}

let paint: MeshPhysicalMaterial | null = null;
/** Glossy lacquer over the baked gradient, with a hint of iridescence. Shared. */
function paintMaterial(): MeshPhysicalMaterial {
  paint ??= new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 0.35,
    iridescenceIOR: 1.3,
    envMapIntensity: 1.5,
  });
  return paint;
}

const glass = new Map<Palette, MeshPhysicalMaterial>();
/** Frosted glass tinted by the palette's brightest hue. */
function glassMaterial(palette: Palette): MeshPhysicalMaterial {
  let material = glass.get(palette);
  if (!material) {
    const stops = PALETTES[palette];
    material = new MeshPhysicalMaterial({
      color: stops[stops.length - 2],
      transmission: 1,
      thickness: 0.6,
      roughness: 0.12,
      ior: 1.45,
      iridescence: 0.6,
      clearcoat: 1,
      attenuationColor: stops[1],
      attenuationDistance: 1.4,
      envMapIntensity: 1.4,
    });
    glass.set(palette, material);
  }
  return material;
}

function Wire({ wire, time }: { wire: SceneWire; time: RefObject<Clock> }) {
  const { w, h, unit } = useFrameUnits();
  const group = useRef<Group>(null);
  const points = useMemo(
    () =>
      wire.points.map(
        ([x, y]) => [x * w, y * h, -0.5] as [number, number, number],
      ),
    [wire.points, w, h],
  );
  useFrame(() => {
    if (group.current) {
      const enter = easeOut(clamp((time.current.t - 0.4) / ENTER));
      group.current.scale.setScalar(Math.max(enter, 1e-3));
      group.current.visible = enter > 0;
    }
  });
  const ends = wire.nodes ? [points[0], points[points.length - 1]] : [];
  return (
    <group ref={group}>
      <Line
        points={points}
        color="#ffffff"
        lineWidth={1.1}
        transparent
        opacity={0.55}
      />
      {ends.map((point) => (
        <mesh key={point.join()} position={point}>
          <sphereGeometry args={[0.05 * unit, 16, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  );
}

/** The pointer, -1..1 on each axis, eased by the caller. Still with reduced motion. */
function usePointerLean(reduced: boolean) {
  const lean = useRef<[number, number]>([0, 0]);
  useEffect(() => {
    if (reduced) return;
    const onMove = (event: PointerEvent) => {
      lean.current = [
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      ];
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);
  return lean;
}

function clamp(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}
