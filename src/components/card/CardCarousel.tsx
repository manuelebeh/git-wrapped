"use client";

import { useLocale, useTranslations } from "next-intl";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import type { SkyHue } from "@/lib/design/sky";
import { useCardHues } from "./CardHue";
import type { cardPreviews } from "./card-content";
import { type CardKind, cardPath } from "./card-url";
import { HUE_INK } from "./vs-content";

// The story's cards side by side (US-13, docs/design.md §13): one in the middle, the edges of
// its neighbours showing, swiped from left to right.

const middle = (item: HTMLElement) => item.offsetLeft + item.offsetWidth / 2;

export type CardPreview = ReturnType<typeof cardPreviews>[number];

/** The card in the middle, its colour and its picture. */
export function useCardChoice(
  cards: CardPreview[],
  login: string,
  year: number,
) {
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const [hues, setHue] = useCardHues();
  const card = cards[Math.min(index, cards.length - 1)];
  const imageUrl = (kind: CardKind) =>
    cardPath(locale, login, year, "story", hues[kind], kind);
  return {
    index,
    setIndex,
    card,
    hues,
    hue: hues[card.kind],
    pick: (hue: SkyHue) => setHue(card.kind, hue),
    imageUrl,
    image: imageUrl(card.kind),
    fileName: `git-wrapped-${login}-${year}-${card.kind}.png`,
  };
}

export function CardCarousel({
  cards,
  choice,
  width,
  spread = false,
  onTouch,
}: {
  cards: CardPreview[];
  choice: ReturnType<typeof useCardChoice>;
  /** A card's CSS width. */
  width: string;
  /** On a wide screen, all the cards side by side, with nothing to swipe. */
  spread?: boolean;
  /** The visitor is looking through the cards. */
  onTouch?: () => void;
}) {
  const t = useTranslations("Slides.summary");
  const reduced = usePrefersReducedMotion();
  const rail = useRef<HTMLUListElement>(null);
  const items = () => Array.from(rail.current?.children ?? []) as HTMLElement[];

  function show(index: number) {
    onTouch?.();
    const list = rail.current;
    const item = items()[index];
    if (!list || !item) return;
    // Side by side, nothing scrolls: the card is picked directly.
    if (list.scrollWidth <= list.clientWidth) return choice.setIndex(index);
    list.scrollTo({
      left: middle(item) - list.clientWidth / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  // A new width (a turned phone) keeps the chosen card in the middle.
  const chosen = useRef(choice.index);
  useEffect(() => {
    chosen.current = choice.index;
  }, [choice.index]);
  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const item = list.children[chosen.current] as HTMLElement | undefined;
      if (item) list.scrollLeft = middle(item) - list.clientWidth / 2;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // The card nearest the middle is the one the buttons under the rail are about.
  function follow() {
    const list = rail.current;
    // Nothing scrolls when the cards sit side by side: the choice stays.
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const centre = list.scrollLeft + list.clientWidth / 2;
    const distances = items().map((item) => Math.abs(middle(item) - centre));
    const nearest = distances.indexOf(Math.min(...distances));
    if (nearest !== choice.index) choice.setIndex(nearest);
  }

  return (
    // data-interactive: a swipe or a tap here must not move the story.
    <div
      data-interactive
      className="flex w-full flex-col items-center gap-3"
      style={{ "--card": width } as CSSProperties}
    >
      <ul
        ref={rail}
        aria-label={t("cards")}
        onScroll={follow}
        onPointerDown={onTouch}
        onWheel={onTouch}
        className={`relative flex w-full snap-x snap-mandatory gap-3 overflow-x-auto px-[calc(50%-var(--card)/2)] py-1 [scrollbar-width:none] ${
          spread ? "lg:justify-center lg:gap-5 lg:px-0" : ""
        }`}
      >
        {cards.map((card, i) => (
          <li key={card.kind} className="w-(--card) shrink-0 snap-center">
            <button
              type="button"
              aria-label={card.alt}
              aria-current={i === choice.index}
              onClick={() => show(i)}
              onFocus={onTouch}
              className={`block w-full rounded-xl ring-2 ring-key/40 transition-[filter] ${
                i === choice.index ? "" : "brightness-50"
              }`}
              // The ring follows the background picked under the card.
              style={
                { "--key": HUE_INK[choice.hues[card.kind]] } as CSSProperties
              }
            >
              {/* biome-ignore lint/performance/noImgElement: a generated PNG, already sized */}
              <img
                src={choice.imageUrl(card.kind)}
                alt=""
                width={1080}
                height={1920}
                className="h-auto w-full rounded-xl"
              />
            </button>
          </li>
        ))}
      </ul>
      {cards.length > 1 ? (
        <div className={`flex justify-center ${spread ? "lg:hidden" : ""}`}>
          {cards.map((card, i) => (
            <button
              key={card.kind}
              type="button"
              aria-label={t("card", { current: i + 1, total: cards.length })}
              aria-pressed={i === choice.index}
              onClick={() => show(i)}
              onFocus={onTouch}
              className="grid size-6 place-items-center"
            >
              <span
                className={`size-2 rounded-full ${
                  i === choice.index ? "bg-white" : "bg-white/35"
                }`}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
