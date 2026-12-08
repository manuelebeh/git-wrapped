"use client";

import { useEffect, useState } from "react";

const TILE = 128;

/** Strongest alpha of a grain pixel (out of 255). */
const STRENGTH = 12;

/**
 * A tile of monochrome noise, as a data URL: each pixel lightens or darkens a little through
 * its own alpha. No blend mode: inside a fading layer (a slide's or the story's entrance),
 * iOS Safari had nothing to blend an overlay with and showed the noise raw, as a grey haze.
 */
function noiseTile(): string {
  const canvas = document.createElement("canvas");
  canvas.width = TILE;
  canvas.height = TILE;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(TILE, TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.random() < 0.5 ? 0 : 255;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = Math.random() * STRENGTH;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

// Grain over the background art (docs/design.md §5): fine monochrome noise,
// moved about 12 times a second by CSS (.story-grain), still with reduced motion.
export function Grain() {
  const [tile, setTile] = useState<string | null>(null);
  useEffect(() => setTile(noiseTile()), []);
  if (!tile) return null;
  return (
    <div
      aria-hidden="true"
      className="story-grain pointer-events-none absolute -inset-[20%]"
      style={{ backgroundImage: `url(${tile})` }}
    />
  );
}
