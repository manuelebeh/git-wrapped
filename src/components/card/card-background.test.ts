import { describe, expect, it } from "vitest";
import { COLOURS } from "@/lib/design/chapters";
import { SKY_HUES } from "@/lib/design/sky";
import { contrast, css } from "@/lib/design/tokens.test-helpers";
import {
  backgroundPixels,
  cardBackground,
  SKY_COLOURS,
} from "./card-background";

const WIDTH = 108;
const HEIGHT = 192;

describe("card background", () => {
  it("takes the colours of the story's skies (globals.css)", () => {
    // Violet is the sky's default: its values sit on .copilot-sky itself, as tokens.
    for (const hue of SKY_HUES.filter((hue) => hue !== "violet")) {
      const block = css.match(
        new RegExp(`\\.copilot-sky\\[data-hue="${hue}"\\]\\s*\\{([^}]*)\\}`),
      )?.[1];
      for (const [i, name] of ["a", "b", "c"].entries()) {
        expect(block, hue).toContain(`--sky-${name}: ${SKY_COLOURS[hue][i]};`);
      }
    }
  });

  it("keeps the middle dark enough for white text, in every hue", () => {
    for (const hue of SKY_HUES) {
      const pixels = backgroundPixels(hue, WIDTH, HEIGHT);
      let worst = 21;
      for (let y = HEIGHT / 4; y < (HEIGHT * 3) / 4; y++) {
        for (let x = WIDTH / 4; x < (WIDTH * 3) / 4; x++) {
          const at = (y * WIDTH + x) * 3;
          const hex = [...pixels.slice(at, at + 3)]
            .map((value) => value.toString(16).padStart(2, "0"))
            .join("");
          worst = Math.min(worst, contrast(COLOURS.white, `#${hex}`));
        }
      }
      expect(worst, hue).toBeGreaterThanOrEqual(7);
    }
  });

  it("is a PNG at half the card's size", async () => {
    const url = await cardBackground("teal", { width: 1200, height: 630 });
    const file = Buffer.from(url.split(",")[1], "base64");
    expect(file.subarray(1, 4).toString()).toBe("PNG");
    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([600, 315]);
  });
});
