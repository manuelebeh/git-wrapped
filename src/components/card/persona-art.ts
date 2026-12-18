import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PersonaId } from "@/lib/stats/types";

// The persona art of the share card: the same 3D compositions as the persona slide
// (src/components/three/scenes.ts), drawn once to transparent 900 px PNGs, because next/og
// cannot render WebGL. Re-render them when a persona scene changes.

const dir = join(process.cwd(), "src/components/card/persona");

const cache = new Map<PersonaId, Promise<string | null>>();

/** The persona's picture as a data URL, or null (the card then draws the SVG shapes). */
export function personaArt(id: PersonaId): Promise<string | null> {
  let art = cache.get(id);
  if (!art) {
    art = readFile(join(dir, `${id}.png`))
      .then((file) => `data:image/png;base64,${file.toString("base64")}`)
      .catch(() => null);
    cache.set(id, art);
  }
  return art;
}
