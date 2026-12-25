import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import { LiveAnnouncement, RankRow, Reveal } from "../primitives";
import { StoryFrame } from "../StoryFrame";
import { StoryLoading } from "../StoryLoading";
import { kindsSlide } from "./KindsSlide";
import { languagesSlide } from "./LanguagesSlide";
import { repositoriesSlide } from "./RepositoriesSlide";
import { trophiesSlide } from "./TrophiesSlide";

vi.mock("next-intl/server", () => {
  const t = Object.assign((key: string) => key, {
    rich: (key: string) => key,
    markup: (key: string) => key,
  });
  return {
    getTranslations: async () => t,
    getFormatter: async () => ({
      number: String,
      dateTime: () => "",
      relativeTime: () => "",
    }),
  };
});

vi.mock("../../intro/WarpCanvas", () => ({
  CruiseCanvas: () => null,
}));

function findElements(
  node: ReactNode,
  predicate: (el: React.ReactElement<{ children?: ReactNode }>) => boolean,
): React.ReactElement<{ children?: ReactNode }>[] {
  const out: React.ReactElement<{ children?: ReactNode }>[] = [];
  for (const child of Children.toArray(node)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (predicate(child)) out.push(child);
    out.push(...findElements(child.props.children, predicate));
  }
  return out;
}

describe("story accessibility", () => {
  it("renders a single <main> landmark in StoryFrame and StoryLoading", async () => {
    const frameHtml = renderToStaticMarkup(<StoryFrame>ok</StoryFrame>);
    expect(frameHtml).toContain("<main");

    const loadingHtml = renderToStaticMarkup(await StoryLoading());
    expect(loadingHtml.match(/<main\b/g)).toHaveLength(1);
    expect(loadingHtml).toContain("data-story-pending");
  });

  it("renders <li> directly inside <ul>/<ol> for ranked and trophy slides", async () => {
    const data = loadFixture("active-year").data;
    const stats = computeStats(data, null);
    stats.portrait.trophies = [
      { slug: "pull-shark", name: "Pull Shark", tier: "gold", times: "x2" },
    ];

    const slides = await Promise.all([
      trophiesSlide(stats),
      kindsSlide(stats),
      languagesSlide(stats),
      repositoriesSlide(stats),
    ]);

    for (const slide of slides) {
      expect(slide).not.toBeNull();
      const lists = findElements(
        slide?.content,
        (el) => el.type === "ul" || el.type === "ol",
      );
      expect(lists.length, slide?.id).toBeGreaterThan(0);
      for (const list of lists) {
        const items = Children.toArray(list.props.children);
        expect(items.length, slide?.id).toBeGreaterThan(0);
        for (const item of items) {
          expect(isValidElement(item), slide?.id).toBe(true);
          if (!isValidElement<Record<string, unknown>>(item)) continue;
          const isLiReveal = item.type === Reveal && item.props.as === "li";
          const isOrderedRankRow =
            item.type === RankRow && item.props.order !== undefined;
          expect(isLiReveal || isOrderedRankRow, slide?.id).toBe(true);
        }
      }
    }
  });

  it("renders LiveAnnouncement as empty markup on SSR", () => {
    expect(
      renderToStaticMarkup(<LiveAnnouncement slideId="persona" text="x" />),
    ).toBe("");
  });
});
