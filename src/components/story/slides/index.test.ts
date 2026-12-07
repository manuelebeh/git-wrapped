import { describe, expect, it, vi } from "vitest";
import { type FixtureName, loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import { buildSlides } from ".";

// Slides only need translations to build: return the key, which is enough to route.
vi.mock("next-intl/server", () => {
  const t = Object.assign((key: string) => key, {
    rich: (key: string) => key,
    markup: (key: string) => key,
  });
  return {
    getTranslations: async () => t,
    getLocale: async () => "en",
    getMessages: async () => ({}),
    getFormatter: async () => ({
      number: String,
      dateTime: () => "",
      relativeTime: () => "",
    }),
  };
});

async function slideIds(name: FixtureName) {
  const data = loadFixture(name).data;
  const slides = await buildSlides(computeStats(data, null), data);
  return slides.map((slide) => slide.id);
}

describe("buildSlides", () => {
  it("tells a year without contributions in three slides (US-14)", async () => {
    expect(await slideIds("empty-year")).toEqual(["intro", "quiet", "summary"]);
  });

  it("tells an active year in full, without the quiet slide", async () => {
    const ids = await slideIds("active-year");
    expect(ids).toEqual([
      "intro",
      "total",
      "breakdown",
      "commits",
      "pulls",
      "heatmap",
      "streak",
      "rhythm",
      "time",
      "languages",
      "repositories",
      "obsession",
      "kinds",
      "persona",
      "summary",
    ]);
  });
});
