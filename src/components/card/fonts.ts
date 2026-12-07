import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Fonts of the share card. Satori reads only static TTF, OTF or WOFF files, not the variable
// Archivo of the story: these are its static instances at width 125%, from Google Fonts
// (OFL, licences next to the files). Read once per server process.

const dir = join(process.cwd(), "src/components/card/fonts");

const [archivoBlack, archivo, geist, geistBold, monaBlack, mona, monaBold] =
  await Promise.all(
    [
      "Archivo-ExpandedBlack.ttf",
      "Archivo-Expanded.ttf",
      "Geist-Regular.ttf",
      "Geist-Bold.ttf",
      "MonaSans-Black.ttf",
      "MonaSans-Regular.ttf",
      "MonaSans-Bold.ttf",
    ].map((file) => readFile(join(dir, file))),
  );

export const CARD_FONTS = [
  { name: "Mona Sans", data: monaBlack, weight: 900, style: "normal" },
  { name: "Mona Sans", data: mona, weight: 400, style: "normal" },
  { name: "Mona Sans", data: monaBold, weight: 700, style: "normal" },
  { name: "Archivo", data: archivoBlack, weight: 900, style: "normal" },
  { name: "Archivo", data: archivo, weight: 400, style: "normal" },
  { name: "Geist", data: geist, weight: 400, style: "normal" },
  { name: "Geist", data: geistBold, weight: 700, style: "normal" },
] as const;
