"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import type { SkyHue } from "@/lib/design/sky";
import { type CardKind, DEFAULT_CARD_HUES } from "./card-url";

// The background picked for each share card, shared by the story's summary slide and the page
// after the story: the choice must survive the end of the story.

type CardHues = readonly [
  Record<CardKind, SkyHue>,
  (card: CardKind, hue: SkyHue) => void,
];

const CardHueContext = createContext<CardHues | null>(null);

function useHueState(): CardHues {
  const [hues, setHues] = useState(DEFAULT_CARD_HUES);
  return [hues, (card, hue) => setHues((all) => ({ ...all, [card]: hue }))];
}

export function CardHueProvider({ children }: { children: ReactNode }) {
  return (
    <CardHueContext.Provider value={useHueState()}>
      {children}
    </CardHueContext.Provider>
  );
}

/** The shared choices, or choices of their own where there is no provider. */
export function useCardHues(): CardHues {
  const own = useHueState();
  return useContext(CardHueContext) ?? own;
}
