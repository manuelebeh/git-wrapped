import { Shape } from "three";
import { LOGO_HEIGHT, LOGO_WIDTH } from "./logo-paths";

// The mark's two paths as three.js shapes, so the 3D logo has exactly the flat one's outline.
// Centred, y up, scaled so the whole mark is `LOGO_UNITS` wide.

export const LOGO_UNITS = 4;
const SCALE = LOGO_UNITS / LOGO_WIDTH;
export const LOGO_UNITS_HIGH = LOGO_HEIGHT * SCALE;

/** Reads the commands logo-paths.ts uses: absolute M, L, C and Z. */
export function logoShape(path: string): Shape {
  const shape = new Shape();
  for (const [segment] of path.matchAll(/[MLCZ][^MLCZ]*/g)) {
    const numbers = segment.slice(1).trim().split(/\s+/).map(Number);
    const at = (i: number): [number, number] => [
      (numbers[i] - LOGO_WIDTH / 2) * SCALE,
      (LOGO_HEIGHT / 2 - numbers[i + 1]) * SCALE,
    ];
    if (segment[0] === "M") shape.moveTo(...at(0));
    else if (segment[0] === "L") shape.lineTo(...at(0));
    else if (segment[0] === "C")
      shape.bezierCurveTo(...at(0), ...at(2), ...at(4));
    else shape.closePath();
  }
  return shape;
}
