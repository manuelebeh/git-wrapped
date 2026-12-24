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
import { cardContent, fallbackContent } from "./card-content";
import { CARD_FONTS } from "./fonts";
import { CARD_FORMATS, FallbackCard, ShareCard, unfold } from "./ShareCard";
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
    expect(card.numbers).toHaveLength(3);
    expect(card.quiet).toBeNull();
  });

  it("formats numbers and labels for the locale", () => {
    const card = content(stats("active-year"), "fr");
    expect(card.eyebrow).toBe("2025 en code");
    expect(card.numbers[1].label).toMatch(/d'affilée$/);
  });

  it("separates French thousands with a space the card's fonts have", () => {
    expect(content(stats("current-year"), "fr").numbers[0].value).toBe(
      "4\u00a0103",
    );
  });

  it("says so far for the current year", () => {
    expect(content(stats("current-year")).eyebrow).toMatch(/so far/);
  });

  it("has no persona and no numbers for the empty year (US-14)", () => {
    const card = content(stats("empty-year"));
    expect(card.persona).toBeNull();
    expect(card.numbers).toEqual([]);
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
    walk(unfold(<ShareCard content={card} avatar={null} format="story" />));
    expect([...types]).toEqual(["string"]);
  });
});

describe("ShareCard", () => {
  const base = stats("active-year");
  for (const format of ["story", "link"] as const) {
    it(`draws every persona as a ${format} card`, async () => {
      for (const id of PERSONAS) {
        const card = content({ ...base, persona: { id, value: 1 } }, "fr");
        const png = await render(
          <ShareCard content={card} avatar={null} format={format} />,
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
        <ShareCard content={card} avatar={null} format="story" />,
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
            <ShareCard content={empty} avatar={null} format={format} />,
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
