import {
  type BufferGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PALETTES, type Palette, type ShapeKind } from "./scenes";

// Geometries for the Universe solids (scenes.ts), each about one unit across, centred, with
// the palette baked in as a vertical gradient (vertex colours). Cached: a scene change only
// builds what it has not seen yet, and nothing is disposed while the page lives.

const cache = new Map<string, BufferGeometry>();

export type BaseKind = Exclude<ShapeKind, "stack">;

export function solid(
  kind: BaseKind,
  palette: Palette,
  axis = 1,
): BufferGeometry {
  const key = `${kind}:${palette}:${axis}`;
  let geometry = cache.get(key);
  if (!geometry) {
    geometry = build(kind);
    geometry.center();
    paint(geometry, PALETTES[palette], axis);
    cache.set(key, geometry);
  }
  return geometry;
}

const BEVEL = {
  bevelEnabled: true,
  bevelSegments: 8,
  curveSegments: 48,
} as const;

function build(kind: BaseKind): BufferGeometry {
  switch (kind) {
    case "pill":
      return extrude(stadium(1, 0.62), 0.16, 0.06);
    case "disc":
      return extrude(circle(0.5), 0.2, 0.08);
    case "ring":
      return new TorusGeometry(0.4, 0.12, 32, 96);
    case "star":
      return extrude(star(0.5, 0.13), 0.18, 0.06);
    case "halfpipe":
      return extrude(halfRing(0.5, 0.26), 0.42, 0.05);
    case "quarter":
      return extrude(quarter(1), 0.24, 0.06);
    case "lens":
      return extrude(lens(0.5, 0.36), 0.2, 0.08);
    case "orb":
      return new SphereGeometry(0.5, 64, 48);
    case "cube":
      return new RoundedBoxGeometry(0.8, 0.8, 0.8, 6, 0.12);
    case "arc":
      return new TorusGeometry(0.4, 0.13, 32, 64, Math.PI);
    case "blob":
      return blob();
    case "cone":
      return new ConeGeometry(0.42, 0.9, 64, 1);
    case "keycap":
      return extrude(keycap(0.8, 0.22), 0.3, 0.07);
    case "capsule":
      return new CapsuleGeometry(0.17, 0.62, 12, 32).rotateZ(Math.PI / 2);
  }
}

function extrude(shape: Shape, depth: number, bevel: number): BufferGeometry {
  return new ExtrudeGeometry(shape, {
    ...BEVEL,
    depth,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
  });
}

function circle(r: number): Shape {
  const shape = new Shape();
  shape.absarc(0, 0, r, 0, Math.PI * 2, false);
  return shape;
}

/** A stadium (rounded rectangle with round ends), `w` wide and `h` high. */
function stadium(w: number, h: number): Shape {
  const r = h / 2;
  const x = w / 2 - r;
  const shape = new Shape();
  shape.moveTo(-x, -r);
  shape.lineTo(x, -r);
  shape.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-x, r);
  shape.absarc(-x, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return shape;
}

/** A four-point star with concave sides; `pinch` pulls the sides toward the centre. */
function star(r: number, pinch: number): Shape {
  const tips: [number, number][] = [
    [0, r],
    [r, 0],
    [0, -r],
    [-r, 0],
  ];
  const shape = new Shape();
  shape.moveTo(0, r);
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = tips[i];
    const [bx, by] = tips[(i + 1) % 4];
    shape.quadraticCurveTo((ax + bx) * pinch, (ay + by) * pinch, bx, by);
  }
  return shape;
}

/** The upper half of a ring: outer radius `r`, band `band` thick. */
function halfRing(r: number, band: number): Shape {
  const shape = new Shape();
  shape.moveTo(r, 0);
  shape.absarc(0, 0, r, 0, Math.PI, false);
  shape.lineTo(-(r - band), 0);
  shape.absarc(0, 0, r - band, Math.PI, 0, true);
  shape.lineTo(r, 0);
  return shape;
}

/** A rounded square of side `side` with a rounded hole, the band `band` wide. */
function keycap(side: number, band: number): Shape {
  const shape = roundedSquare(side, side * 0.28);
  const hole = roundedSquare(side - band * 2, (side - band * 2) * 0.22);
  shape.holes.push(hole);
  return shape;
}

function roundedSquare(side: number, r: number): Shape {
  const h = side / 2;
  const shape = new Shape();
  shape.moveTo(-h + r, -h);
  shape.lineTo(h - r, -h);
  shape.quadraticCurveTo(h, -h, h, -h + r);
  shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h);
  shape.lineTo(-h + r, h);
  shape.quadraticCurveTo(-h, h, -h, h - r);
  shape.lineTo(-h, -h + r);
  shape.quadraticCurveTo(-h, -h, -h + r, -h);
  return shape;
}

/** A soft sphere with a few slow bumps (smooth sines, no noise texture). */
function blob(): BufferGeometry {
  const geometry = new SphereGeometry(0.5, 96, 64);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const bump =
      1 +
      0.12 * Math.sin(x * 5.1 + y * 2.3) +
      0.08 * Math.sin(y * 6.7 - z * 3.1) +
      0.06 * Math.sin(z * 7.9 + x * 1.7);
    position.setXYZ(i, x * bump, y * bump, z * bump);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A quarter disc of radius `r`, its corner at the origin. */
function quarter(r: number): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(r, 0);
  shape.absarc(0, 0, r, 0, Math.PI / 2, false);
  shape.lineTo(0, 0);
  return shape;
}

/** Two arcs meeting in points: a petal `h` high and `w` wide at its widest. */
function lens(h: number, w: number): Shape {
  const shape = new Shape();
  shape.moveTo(0, -h);
  shape.quadraticCurveTo(w * 1.1, 0, 0, h);
  shape.quadraticCurveTo(-w * 1.1, 0, 0, -h);
  return shape;
}

/** Bakes the colour stops into the geometry along `axis` (0 x, 1 y, 2 z), bottom to top. */
function paint(
  geometry: BufferGeometry,
  stops: readonly string[],
  axis: number,
) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;
  const min = box.min.getComponent(axis);
  const span = box.max.getComponent(axis) - min || 1;
  const colours = stops.map((stop) => new Color(stop));
  const position = geometry.getAttribute("position");
  const values = new Float32Array(position.count * 3);
  const colour = new Color();
  for (let i = 0; i < position.count; i++) {
    const t = (position.getComponent(i, axis) - min) / span;
    const scaled = Math.min(Math.max(t, 0), 1) * (colours.length - 1);
    const index = Math.min(Math.floor(scaled), colours.length - 2);
    colour.lerpColors(colours[index], colours[index + 1], scaled - index);
    values.set([colour.r, colour.g, colour.b], i * 3);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(values, 3));
}
