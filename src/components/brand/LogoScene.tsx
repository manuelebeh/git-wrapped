"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  ExtrudeGeometry,
  type Group,
  MeshPhysicalMaterial,
} from "three";
import { appearAt, blurAt, monoAt, poseAt, SETTLED } from "./logo-motion";
import { LOGO_BOOKMARK, LOGO_DISC } from "./logo-paths";
import { LOGO_UNITS, LOGO_UNITS_HIGH, logoShape } from "./logo-shape";

// The logo in 3D, over the whole screen (docs/design.md §12). Loaded on demand by LogoSplash.
// At rest it faces front and measures `width` px in the middle of the screen, so the flat
// logo can take its place.

/**
 * The colours it arrives with (sky-4 and sky-3, globals.css) and the white it turns into, the
 * disc see-through like the flat mark's (Logo.tsx).
 */
const PARTS = [
  {
    path: LOGO_DISC,
    depth: 0.55,
    front: 0,
    colour: "#3ddc97",
    mono: "#e6e8f2",
    opacity: 0.4,
  },
  {
    path: LOGO_BOOKMARK,
    depth: 0.75,
    front: 0.08,
    colour: "#2f6bff",
    mono: "#eef0fa",
    opacity: 0.95,
  },
] as const;

export default function LogoScene({
  width,
  onSettled,
}: {
  width: number;
  onSettled: () => void;
}) {
  return (
    <Canvas
      // No tone mapping: the brand colours come out as they are.
      flat
      dpr={[1, 2]}
      camera={{ position: [0, 0, 14], fov: 30, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={2.1} />
      <directionalLight position={[-4, 6, 6]} intensity={1.5} />
      <directionalLight position={[6, -1, 2]} intensity={0.5} />
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2}
          position={[0, 5, 3]}
          scale={[10, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          position={[-6, 0, 2]}
          rotation-y={Math.PI / 2}
          scale={[6, 3, 1]}
        />
      </Environment>
      <Mark width={width} onSettled={onSettled} />
    </Canvas>
  );
}

function Mark({ width, onSettled }: { width: number; onSettled: () => void }) {
  const viewport = useThree((state) => state.viewport);
  const size = useThree((state) => state.size);
  const canvas = useThree((state) => state.gl.domElement);
  const floor = useRef<Group>(null);
  const body = useRef<Group>(null);
  const time = useRef(0);
  const settled = useRef(false);

  const parts = useMemo(
    () =>
      PARTS.map((part) => {
        const geometry = new ExtrudeGeometry(logoShape(part.path), {
          depth: part.depth,
          bevelEnabled: false,
          curveSegments: 48,
        });
        geometry.translate(0, 0, part.front - part.depth);
        const material = new MeshPhysicalMaterial({
          color: part.colour,
          transparent: true,
          roughness: 0.35,
          clearcoat: 1,
          clearcoatRoughness: 0.15,
          envMapIntensity: 0.35,
        });
        return {
          geometry,
          material,
          colour: new Color(part.colour),
          mono: new Color(part.mono),
          opacity: part.opacity,
        };
      }),
    [],
  );

  useEffect(() => {
    return () => {
      for (const part of parts) {
        part.geometry.dispose();
        part.material.dispose();
      }
    };
  }, [parts]);

  // World units for one logo unit, so the mark at rest is `width` px wide.
  const scale = (width * viewport.width) / size.width / LOGO_UNITS;
  const height = LOGO_UNITS_HIGH * scale;

  useFrame((_, delta) => {
    if (!floor.current || !body.current) return;
    // A stalled frame (the landing's solids compiling) slows the entrance rather than skips it.
    time.current += Math.min(delta, 0.05);
    const pose = poseAt(time.current);
    const mono = monoAt(time.current);
    const blur = blurAt(time.current);
    canvas.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : "";
    canvas.style.opacity = String(appearAt(time.current));
    floor.current.position.set(
      0,
      pose.y * height - height / 2,
      pose.z * LOGO_UNITS * scale,
    );
    floor.current.scale.set(pose.sx, pose.sy, pose.sx);
    body.current.rotation.y = pose.turn;
    for (const part of parts) {
      part.material.color.lerpColors(part.colour, part.mono, mono);
      part.material.opacity = 1 - (1 - part.opacity) * mono;
    }
    if (!settled.current && time.current >= SETTLED) {
      settled.current = true;
      onSettled();
    }
  });

  return (
    // The slight give is from the bottom of the mark, the turn around its middle.
    <group ref={floor}>
      <group ref={body} position-y={height / 2} scale={scale}>
        {parts.map((part) => (
          <mesh
            key={part.geometry.uuid}
            geometry={part.geometry}
            material={part.material}
          />
        ))}
      </group>
    </group>
  );
}
