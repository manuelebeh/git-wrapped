import { describe, expect, it } from "vitest";
import {
  ART_KINDS,
  bandMask,
  fieldIntensity,
  parseHex,
  rampTable,
} from "./art";

describe("bandMask", () => {
  it("keeps the text band (35% to 65% of the height) clear", () => {
    for (const v of [0.35, 0.4, 0.5, 0.6, 0.65]) expect(bandMask(v)).toBe(0);
  });

  it("allows the full art near the top and bottom edges", () => {
    for (const v of [0, 0.1, 0.22, 0.78, 0.9, 1]) expect(bandMask(v)).toBe(1);
  });
});

describe("fieldIntensity", () => {
  const samples = [0, 0.13, 0.27, 0.5, 0.71, 0.88, 1];

  it("stays between 0 and 1 for every kind", () => {
    for (const kind of ART_KINDS) {
      for (const u of samples) {
        for (const v of samples) {
          for (const phase of [0, 1, 3, 6]) {
            const f = fieldIntensity(kind, u, v, 2, phase);
            expect(f, `${kind} ${u} ${v} ${phase}`).toBeGreaterThanOrEqual(0);
            expect(f).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it("puts colour near the edges of the frame for every kind", () => {
    for (const kind of ART_KINDS) {
      let edge = 0;
      for (let u = 0; u <= 1; u += 0.02) {
        for (const v of [0.02, 0.05, 0.08, 0.92, 0.95, 0.98]) {
          edge = Math.max(edge, fieldIntensity(kind, u, v, 2, 0));
        }
      }
      expect(edge, kind).toBeGreaterThan(0.5);
    }
  });

  it("moves with the phase", () => {
    for (const kind of ART_KINDS) {
      const changed = samples.some(
        (u) =>
          fieldIntensity(kind, u, 0.1, 2, 0) !==
          fieldIntensity(kind, u, 0.1, 2, 2),
      );
      expect(changed, kind).toBe(true);
    }
  });
});

describe("rampTable", () => {
  const ramp = [
    "#102030",
    "#204060",
    "#306090",
    "#4080c0",
    "#50a0f0",
    "#ffffff",
  ];
  const table = rampTable("#141414", ramp);
  const at = (i: number) => Array.from(table.slice(i * 3, i * 3 + 3));

  it("starts on the ground and ends on the hottest stop", () => {
    expect(at(0)).toEqual(parseHex("#141414"));
    expect(at(255)).toEqual(parseHex("#ffffff"));
  });

  it("reaches the dark halo (ramp 1) before climbing the ramp", () => {
    const halo = parseHex("#102030");
    at(Math.ceil(0.3 * 255)).forEach((c, i) => {
      expect(Math.abs(c - halo[i])).toBeLessThanOrEqual(2);
    });
  });

  it("keeps a margin of pure ground for the faintest art", () => {
    expect(at(20)).toEqual(parseHex("#141414"));
  });
});
