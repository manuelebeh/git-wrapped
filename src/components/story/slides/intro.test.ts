import { describe, expect, it, vi } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import { introSlide } from "./IntroSlide";

vi.mock("next-intl/server", () => {
  const t = Object.assign(
    (_key: string, values?: Record<string, unknown>) =>
      String(values?.name ?? ""),
    {
      rich: (key: string) => key,
      markup: (key: string) => key,
    },
  );
  return { getTranslations: async () => t };
});

describe("introSlide", () => {
  it("falls back to username when name is empty or whitespace", async () => {
    const base = computeStats(loadFixture("active-year").data, null);
    for (const name of [null, "", "   "]) {
      const slide = await introSlide({ ...base, name });
      expect(slide.label).toBe(base.username);
    }
  });
});
