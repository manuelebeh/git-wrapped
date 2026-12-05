import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAPTERS } from "./chapters";
import { DURATION, EASE } from "./motion";

const css = readFileSync(
  new URL("../../app/globals.css", import.meta.url),
  "utf8",
);

function token(name: string): string {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`Missing token --${name}`);
  return match[1].trim();
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map(
    (i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

describe("design tokens (docs/design.md)", () => {
  const ground = token("ground");

  it("every key colour passes AAA (7:1) on the ground", () => {
    for (const key of ["green", "cyan", "amber", "pink"]) {
      expect(contrast(token(`key-${key}`), ground)).toBeGreaterThanOrEqual(7);
    }
  });

  it("every chapter sets a key and a full ramp", () => {
    for (const chapter of CHAPTERS) {
      const block = css.match(
        new RegExp(`\\[data-chapter="${chapter}"\\]\\s*\\{([^}]*)\\}`),
      );
      expect(block, chapter).not.toBeNull();
      for (const name of [
        "key",
        ...[1, 2, 3, 4, 5, 6].map((i) => `ramp-${i}`),
      ]) {
        expect(block?.[1], `${chapter} ${name}`).toContain(`--${name}:`);
      }
    }
  });

  it("the motion package uses the same easings and durations as the CSS", () => {
    for (const [name, curve] of Object.entries(EASE)) {
      expect(token(`ease-${name}`)).toBe(`cubic-bezier(${curve.join(", ")})`);
    }
    expect(token("dur-enter")).toBe(`${DURATION.enter}ms`);
    expect(token("dur-push")).toBe(`${DURATION.push}ms`);
    expect(token("dur-count")).toBe(`${DURATION.count}ms`);
    expect(token("stagger")).toBe(`${DURATION.stagger}ms`);
    expect(token("stagger-body")).toBe(`${DURATION.staggerBody}ms`);
  });
});
