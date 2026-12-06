import { describe, expect, it } from "vitest";
import { CHAPTERS, COLOURS, KEYS } from "./chapters";
import { DURATION, EASE } from "./motion";
import { contrast, css, readToken as token } from "./tokens.test-helpers";

describe("design tokens (docs/design.md)", () => {
  const ground = token("ground");

  it("every key colour passes AAA (7:1) on the ground", () => {
    for (const key of KEYS) {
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

  it("every key can be set with data-key", () => {
    for (const key of KEYS) {
      expect(css).toMatch(
        new RegExp(
          `\\[data-key="${key}"\\]\\s*\\{\\s*--key: var\\(--key-${key}\\);`,
        ),
      );
    }
  });

  it("the colour values for the share card match the CSS", () => {
    expect(COLOURS.ground).toBe(token("ground"));
    expect(COLOURS.white).toBe(token("white"));
    for (const key of KEYS) {
      expect(COLOURS[key], key).toBe(token(`key-${key}`));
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
