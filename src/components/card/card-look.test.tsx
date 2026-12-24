import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type AbstractIntlMessages,
  createFormatter,
  createTranslator,
} from "next-intl";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { SKY_HUES } from "@/lib/design/sky";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import { backgroundPixels } from "./card-background";
import { cardContent } from "./card-content";
import looks from "./card-look.json";
import { CARD_KINDS } from "./card-url";
import { CARD_VERSION, VS_CARD_VERSION } from "./card-version";
import { CARD_FONTS } from "./fonts";
import { CARD_FORMATS, type CardFormat, ShareCard, unfold } from "./ShareCard";
import { VsShareCard } from "./VsShareCard";
import { VS_FORMATS, type VsFormat, vsCardContent } from "./vs-content";

// Browsers and the CDN cache a card under its version: a new look under an old version keeps
// showing the old image. This test keeps a hash of the look of each version: what is drawn in every
// language, plus the fonts and persona pictures. The fallback card is left out: it is cached for a
// minute only.

const languages = await Promise.all(
  routing.locales.map(async (locale) => {
    const messages: AbstractIntlMessages = (
      await import(`@/messages/${locale}.json`)
    ).default;
    return {
      t: createTranslator({ locale, messages }),
      format: createFormatter({ locale, timeZone: "UTC" }),
    };
  }),
);
const active = computeStats(loadFixture("active-year").data, null);
// Over a thousand: the separator depends on the language.
const busy = computeStats(loadFixture("current-year").data, null);
const quiet = computeStats(loadFixture("quiet-year").data, null);
const empty = computeStats(loadFixture("empty-year").data, null);
const AVATAR = "data:image/png;base64,";

function hash(nodes: ReactNode[], files: Uint8Array[]): string {
  const sum = createHash("sha256");
  // React's own fields (owner, debug data) are left out: only what is drawn counts.
  sum.update(
    JSON.stringify(nodes.map(unfold), (key, value) =>
      key.startsWith("_") || key === "key" ? undefined : value,
    ),
  );
  for (const file of files) sum.update(file);
  return sum.digest("hex").slice(0, 16);
}

const fonts = CARD_FONTS.map((font) => font.data);

function expectLook(
  kind: keyof typeof looks,
  constant: string,
  version: number,
  look: string,
) {
  const known: Record<string, string> = looks[kind];
  expect(
    look,
    `The look of the card changed. Raise ${constant} in card-version.ts, then add the new version with "${look}" to "${kind}" in card-look.json. Never edit the line of a published version.`,
  ).toBe(known[version]);
}

describe("card look", () => {
  it("changes only with CARD_VERSION", () => {
    const dir = join(process.cwd(), "src/components/card/persona");
    const pictures = readdirSync(dir)
      .filter((file) => file.endsWith(".png"))
      .sort()
      .map((file) => readFileSync(join(dir, file)));
    const cards = (Object.keys(CARD_FORMATS) as CardFormat[]).flatMap((size) =>
      languages.flatMap(({ t, format }) =>
        [active, busy, quiet, empty].flatMap((stats) =>
          [AVATAR, null].flatMap((image) =>
            // Only the story format has several cards.
            (size === "story" ? CARD_KINDS : CARD_KINDS.slice(0, 1)).map(
              (card) => (
                <ShareCard
                  key={card}
                  content={cardContent(stats, t, format)}
                  avatar={image}
                  art={image}
                  background={image}
                  hue="violet"
                  format={size}
                  card={card}
                  site="git-wrapped.example"
                />
              ),
            ),
          ),
        ),
      ),
    );
    // The backgrounds, as pixels: a compressed file could differ between zlib versions.
    const skies = SKY_HUES.flatMap((hue) => [
      backgroundPixels(hue, 54, 96),
      backgroundPixels(hue, 96, 50),
      backgroundPixels(hue, 54, 49, true),
    ]);
    const look = hash(cards, [...fonts, ...pictures, ...skies]);
    expectLook("card", "CARD_VERSION", CARD_VERSION, look);
  });

  it("changes only with VS_CARD_VERSION, for the head to head", () => {
    const cards = (Object.keys(VS_FORMATS) as VsFormat[]).flatMap((size) =>
      languages.flatMap(({ t, format }) =>
        [AVATAR, null].map((image) => (
          <VsShareCard
            key={size}
            content={vsCardContent(
              busy,
              quiet,
              { left: image, right: image },
              t,
              format,
              "blue",
            )}
            format={size}
          />
        )),
      ),
    );
    expectLook("vs", "VS_CARD_VERSION", VS_CARD_VERSION, hash(cards, fonts));
  });
});
