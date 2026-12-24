import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { ImageResponse } from "next/og";
import {
  type AbstractIntlMessages,
  createFormatter,
  createTranslator,
} from "next-intl";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { routing } from "@/i18n/routing";
import { COLOURS } from "@/lib/design/chapters";
import { type FixtureName, loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import type { PersonaId, WrappedStats } from "@/lib/stats/types";
import enMessages from "@/messages/en.json";
import frMessages from "@/messages/fr.json";
import { PERSONA_KEYS } from "../persona/personas";
import { cardBackground } from "./card-background";
import { cardContent, cardPreviews, fallbackContent } from "./card-content";
import { CARD_KINDS } from "./card-url";
import { CARD_FONTS } from "./fonts";
import {
  CARD_FORMATS,
  FallbackCard,
  ShareCard,
  STORY_SKY,
  unfold,
} from "./ShareCard";
import { figureScale, VsShareCard } from "./VsShareCard";
import { VS_FORMATS, type VsFormat, vsCardContent } from "./vs-content";

// Typed loosely, like the messages the route imports by locale.
const en: AbstractIntlMessages = enMessages;
const fr: AbstractIntlMessages = frMessages;

const stats = (name: FixtureName) => computeStats(loadFixture(name).data, null);
const content = (s: WrappedStats, locale: "en" | "fr" = "en") =>
  cardContent(
    s,
    createTranslator({ locale, messages: locale === "en" ? en : fr }),
    createFormatter({ locale }),
  );

const PERSONAS = Object.keys(PERSONA_KEYS) as PersonaId[];

/** The lowest row of an 8-bit RGBA PNG that holds more than the ground's flat colour. */
function lowestInk(png: Uint8Array): number {
  const file = Buffer.from(png);
  const width = file.readUInt32BE(16);
  const chunks: Buffer[] = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    if (file.toString("latin1", at + 4, at + 8) === "IDAT") {
      chunks.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
    }
  }
  const data = inflateSync(Buffer.concat(chunks));
  const stride = width * 4;
  let above = new Uint8Array(stride);
  let lowest = -1;
  for (let y = 0; y * (stride + 1) < data.length; y += 1) {
    const filter = data[y * (stride + 1)];
    const row = new Uint8Array(stride);
    for (let i = 0; i < stride; i += 1) {
      const a = i >= 4 ? row[i - 4] : 0;
      const b = above[i];
      const c = i >= 4 ? above[i - 4] : 0;
      const [pa, pb, pc] = [
        Math.abs(b - c),
        Math.abs(a - c),
        Math.abs(a + b - 2 * c),
      ];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const predicted = [0, a, b, (a + b) >> 1, paeth][filter];
      row[i] = data[y * (stride + 1) + 1 + i] + predicted;
    }
    // The first pixel of a row is in the margin: the ground.
    for (let i = 4; i < stride; i += 4) {
      if (Math.abs(row[i] - row[0]) + Math.abs(row[i + 2] - row[2]) > 24) {
        lowest = y;
        break;
      }
    }
    above = row;
  }
  return lowest;
}

async function render(node: ReactElement, format: keyof typeof CARD_FORMATS) {
  const response = new ImageResponse(node, {
    ...CARD_FORMATS[format],
    fonts: [...CARD_FONTS],
  });
  return new Uint8Array(await response.arrayBuffer());
}

describe("cardContent", () => {
  it("shows the persona in its key with 3 numbers", () => {
    const card = content(stats("active-year"));
    const persona = stats("active-year").persona;
    expect(card.persona?.id).toBe(persona?.id);
    expect(card.ink).toBe(COLOURS[PERSONA_KEYS[persona?.id ?? "metronome"]]);
    expect(card.total?.label).toBe("contributions");
    expect(card.numbers).toHaveLength(6);
    expect(card.heatmap?.length).toBeGreaterThan(50);
    expect(card.quiet).toBeNull();
  });

  it("splits the year into three cards, none of them empty", () => {
    const card = content(stats("active-year"));
    expect(card.pages.map((page) => page.kind)).toEqual(CARD_KINDS);
    for (const { title, blocks } of card.pages) {
      expect(blocks.length, title).toBeGreaterThan(1);
      for (const block of blocks) {
        expect(block.value ?? block.items?.join(), block.label).toBeTruthy();
      }
    }
    expect(card.months).toHaveLength(12);
  });

  it("names repositories without their owner, unless two share a name", () => {
    const active = stats("active-year");
    const top = (names: string[]) =>
      content({
        ...active,
        topRepositories: names.map((nameWithOwner, i) => ({
          ...active.topRepositories[i],
          nameWithOwner,
        })),
      }).pages[0].blocks[1].items;
    expect(top(["org/api", "org/web", "other/web"])).toEqual([
      "api",
      "org/web",
      "other/web",
    ]);
  });

  it("gives the highlights and the persona their own facts", () => {
    const [, highlights, persona] = content(stats("active-year")).pages;
    expect(highlights.blocks.map((block) => block.label)).toEqual([
      "Favourite repository",
      "Longest streak",
      "Busiest month",
      "Favourite day",
      "Active days",
    ]);
    expect(highlights.blocks[0].value).not.toContain("/");
    expect(persona.blocks.length).toBeLessThanOrEqual(4);
    expect(persona.blocks.at(-1)).toMatchObject({
      wide: true,
      sentence: true,
    });
  });

  it("keeps the months and days to come on the current year's highlights", () => {
    const { months } = content(stats("current-year"));
    expect(months).toHaveLength(12);
    // The fixture stops on 5 December: the rest of the month is still to come.
    const december = months[11].cells;
    expect(december.filter((cell) => cell.level === -1)).toHaveLength(26);
    expect(december).toHaveLength(31);
  });

  it("writes every card's text with spaces the card's fonts have", () => {
    const card = content(stats("current-year"), "fr");
    expect(JSON.stringify(card.pages)).not.toMatch(/[\u2009\u202f]/);
  });

  it("describes each card for screen readers", () => {
    const previews = cardPreviews(content(stats("active-year")));
    expect(previews.map((preview) => preview.kind)).toEqual(CARD_KINDS);
    expect(previews[0].alt).toMatch(/Top languages: .+, /);
  });

  it("formats numbers and labels for the locale", () => {
    const card = content(stats("active-year"), "fr");
    expect(card.eyebrow).toBe("2025 en code");
    expect(card.numbers[2].label).toMatch(/d'affilée$/);
  });

  it("separates French thousands with a space the card's fonts have", () => {
    expect(content(stats("current-year"), "fr").total?.value).toBe(
      "4\u00a0103",
    );
  });

  it("says so far for the current year", () => {
    expect(content(stats("current-year")).eyebrow).toMatch(/so far/);
  });

  it("has no persona and no numbers for the empty year (US-14)", () => {
    const card = content(stats("empty-year"));
    expect(card.persona).toBeNull();
    expect(card.total).toBeNull();
    expect(card.numbers).toEqual([]);
    expect(card.heatmap).toBeNull();
    expect(card.pages.map((page) => page.kind)).toEqual(["year"]);
    expect(card.quiet).toMatch(/quiet/);
    expect(card.quiet).not.toMatch(/</);
    expect(card.ink).toBe(COLOURS.white);
  });
});

describe("unfold", () => {
  it("leaves only SVG elements for Satori", () => {
    const types = new Set<string>();
    const walk = (node: ReactNode) => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (isValidElement(node)) {
        const { type, props } = node as ReactElement<{ children?: ReactNode }>;
        types.add(typeof type);
        walk(props.children);
      }
    };
    const card = content(stats("active-year"));
    walk(
      unfold(
        <ShareCard hue="violet" content={card} avatar={null} format="story" />,
      ),
    );
    expect([...types]).toEqual(["string"]);
  });
});

describe("ShareCard", () => {
  const base = stats("active-year");

  // A card with too much to say pushes its foot (the logo and the site) off the picture.
  it("keeps the foot of every card in place, in every language", async () => {
    const long = "a-very-long-login-of-39-characters-here";
    for (const locale of routing.locales) {
      const messages = (await import(`@/messages/${locale}.json`)).default;
      const card = cardContent(
        {
          ...base,
          username: long,
          topStars: 120_000,
          totals: { ...base.totals, pullRequests: 12_345, reviews: 12_345 },
          // The longest persona name of most languages.
          persona: { id: "weekend-warrior", value: 1 },
        },
        createTranslator({ locale, messages }),
        createFormatter({ locale }),
      );
      for (const kind of CARD_KINDS) {
        const png = await render(
          <ShareCard
            content={card}
            avatar={null}
            hue="violet"
            format="story"
            card={kind}
            site="git-wrapped.example"
          />,
          "story",
        );
        // The foot ends 72 px above the bottom edge.
        const foot = lowestInk(png);
        expect(foot, `${locale} ${kind}`).toBeGreaterThan(1750);
        expect(foot, `${locale} ${kind}`).toBeLessThanOrEqual(1850);
      }
    }
  }, 120_000);

  it("draws a different picture for each card", async () => {
    const pictures = new Set<string>();
    for (const kind of CARD_KINDS) {
      const png = await render(
        <ShareCard
          content={content(base)}
          avatar={null}
          hue="violet"
          format="story"
          card={kind}
        />,
        "story",
      );
      pictures.add(createHash("sha256").update(png).digest("hex"));
    }
    expect(pictures.size).toBe(CARD_KINDS.length);
  }, 60_000);

  it("draws every card over its background, with long names", async () => {
    const card = content(base);
    card.pages[0].blocks[0].items = [
      "Jupyter Notebook and a much longer language name",
      "TypeScript",
    ];
    for (const kind of CARD_KINDS) {
      const background = await cardBackground("ember", STORY_SKY);
      const png = await render(
        <ShareCard
          content={card}
          avatar={null}
          background={background}
          hue="ember"
          format="story"
          card={kind}
          site="git-wrapped.example"
        />,
        "story",
      );
      expect([...png.slice(0, 4)], kind).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }
    const background = await cardBackground("ember", CARD_FORMATS.link);
    const png = await render(
      <ShareCard
        content={card}
        avatar={null}
        background={background}
        hue="ember"
        format="link"
      />,
      "link",
    );
    expect([...png.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }, 60_000);

  for (const format of ["story", "link"] as const) {
    it(`draws every persona as a ${format} card`, async () => {
      for (const id of PERSONAS) {
        const card = content({ ...base, persona: { id, value: 1 } }, "fr");
        const png = await render(
          <ShareCard
            hue="violet"
            content={card}
            avatar={null}
            format={format}
          />,
          format,
        );
        // PNG signature.
        expect([...png.slice(0, 4)], id).toEqual([0x89, 0x50, 0x4e, 0x47]);
      }
    }, 60_000);
  }

  it("draws the longest persona name of every locale", async () => {
    for (const locale of routing.locales) {
      const messages: AbstractIntlMessages = (
        await import(`@/messages/${locale}.json`)
      ).default;
      const t = createTranslator({ locale, messages });
      const name = (id: PersonaId) =>
        t.raw(`Slides.persona.names.${id}` as never) as string;
      const id = PERSONAS.reduce((longest, next) =>
        name(next).length > name(longest).length ? next : longest,
      );
      const card = cardContent(
        { ...base, persona: { id, value: 1 } },
        t,
        createFormatter({ locale }),
      );
      const png = await render(
        <ShareCard hue="violet" content={card} avatar={null} format="story" />,
        "story",
      );
      expect([...png.slice(0, 4)], locale).toEqual([0x89, 0x50, 0x4e, 0x47]);
    }
  }, 60_000);

  it("draws the empty year and the fallback card", async () => {
    const empty = content(stats("empty-year"));
    for (const format of ["story", "link"] as const) {
      expect(
        (
          await render(
            <ShareCard
              hue="violet"
              content={empty}
              avatar={null}
              format={format}
            />,
            format,
          )
        ).length,
      ).toBeGreaterThan(0);
    }
    const t = createTranslator({ locale: "en", messages: en });
    expect(
      (await render(<FallbackCard {...fallbackContent(t)} />, "link")).length,
    ).toBeGreaterThan(0);
  }, 60_000);
});

describe("fallbackContent", () => {
  it.each(routing.locales)("has a readable title in %s", async (locale) => {
    const messages: AbstractIntlMessages = (
      await import(`@/messages/${locale}.json`)
    ).default;
    const onError = vi.fn();
    const { tagline } = fallbackContent(
      createTranslator({ locale, messages, onError }),
    );
    // The landing's title holds a tag for its icon: the card has no icon to put there.
    expect(onError).not.toHaveBeenCalled();
    expect(tagline).not.toMatch(/Home\.title|[<>]| {2}/);
  });

  it("is the landing's title, without its icon", () => {
    const t = createTranslator({ locale: "en", messages: en });
    expect(fallbackContent(t).tagline).toBe("Your year in code");
  });
});

describe("vsCardContent", () => {
  const tEn = createTranslator({ locale: "en", messages: en });
  const left = stats("active-year");
  const right = {
    ...left,
    username: "someone-else",
    totals: { ...left.totals, commits: 1 },
  };
  const make = (hue: "blue" | "ember" = "blue") =>
    vsCardContent(
      left,
      right,
      { left: null, right: null },
      tEn,
      createFormatter({ locale: "en" }),
      hue,
    );

  it("names the winner and the score", () => {
    const card = make();
    expect(card.winner).toBe("left");
    expect(card.headline).toBe(`@${left.username} wins`);
    expect(card.score).toMatch(/^\d–\d over four rounds$/);
    expect(card.rows.map((row) => row.id)).toEqual([
      "commits",
      "streak",
      "actionDays",
      "stars",
    ]);
    expect(card.info).toHaveLength(2);
  });

  it("gives the score left then right, like the page, whoever wins", () => {
    const card = vsCardContent(
      right,
      left,
      { left: null, right: null },
      tEn,
      createFormatter({ locale: "en" }),
      "blue",
    );
    expect(card.winner).toBe("right");
    const [first, second] = card.score.split(" ")[0].split("–").map(Number);
    expect(first).toBeLessThan(second);
  });

  it("separates French thousands with a space the card's fonts have", () => {
    const card = vsCardContent(
      { ...left, totals: { ...left.totals, commits: 4103 } },
      right,
      { left: null, right: null },
      createTranslator({ locale: "fr", messages: fr }),
      createFormatter({ locale: "fr" }),
      "blue",
    );
    expect(card.rows[0].left).toBe("4\u00a0103");
  });

  it("takes its ink from the sky colour", () => {
    expect(make("ember").ink).toBe(COLOURS.amber);
    expect(make("blue").ink).toBe(COLOURS.cyan);
  });
});

describe("VsShareCard", () => {
  it("draws every format, with and without avatars", async () => {
    const tFr = createTranslator({ locale: "fr", messages: fr });
    const left = stats("active-year");
    for (const format of Object.keys(VS_FORMATS) as VsFormat[]) {
      for (const [t, locale] of [
        [createTranslator({ locale: "en", messages: en }), "en"],
        [tFr, "fr"],
      ] as const) {
        const card = vsCardContent(
          left,
          stats("quiet-year"),
          { left: null, right: null },
          t,
          createFormatter({ locale }),
          "violet",
        );
        const response = new ImageResponse(
          <VsShareCard content={card} format={format} />,
          { ...VS_FORMATS[format], fonts: [...CARD_FONTS] },
        );
        const png = new Uint8Array(await response.arrayBuffer());
        expect([...png.slice(0, 4)], `${locale} ${format}`).toEqual([
          0x89, 0x50, 0x4e, 0x47,
        ]);
      }
    }
  }, 60_000);
});

describe("figureScale", () => {
  it("keeps up to 7 characters at full size and shrinks longer figures", () => {
    expect(figureScale("123,456", "12")).toBe(1);
    expect(figureScale("12", "1,234,567")).toBeCloseTo(7 / 9);
    expect(figureScale("", "")).toBe(1);
  });
});
