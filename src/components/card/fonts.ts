import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Fonts of the share card. Satori reads only static TTF, OTF or WOFF files, not the variable
// Mona Sans of the story: these are its static instances (OFL, licence at src/fonts/OFL.txt).
// Read once per server process.

const dir = join(process.cwd(), "src/components/card/fonts");

const [monaBlack, mona, monaBold] = await Promise.all(
  ["MonaSans-Black.ttf", "MonaSans-Regular.ttf", "MonaSans-Bold.ttf"].map(
    (file) => readFile(join(dir, file)),
  ),
);

export const CARD_FONTS = [
  { name: "Mona Sans", data: monaBlack, weight: 900, style: "normal" },
  { name: "Mona Sans", data: mona, weight: 400, style: "normal" },
  { name: "Mona Sans", data: monaBold, weight: 700, style: "normal" },
] as const;
