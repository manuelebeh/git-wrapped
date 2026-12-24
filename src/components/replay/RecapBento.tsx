"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import {
  SKY_HUES,
  type SkyLook,
  type SkyVariant,
} from "@/components/backdrop/CopilotSky";
import type { AssetIcon, AssetTone } from "@/components/story/InlineAsset";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { BENTO_POOL, type SceneName } from "@/components/three/scenes";
import type { PersonaId, ProjectKind, WrappedStats } from "@/lib/stats/types";
import { BentoRecapCard } from "./BentoRecapCard";
import { buildRecapCards } from "./recap-cards";

/** Each card's chip, by card id. */
const ICON: Record<string, [AssetIcon, AssetTone]> = {
  contributions: ["pulse", "violet"],
  hours: ["clock", "teal"],
  project: ["repo", "magenta"],
  language: ["code", "ember"],
  streak: ["flame", "ember"],
  commits: ["commit", "violet"],
  pulls: ["pull", "magenta"],
  pushes: ["rocket", "blue"],
  reviews: ["review", "teal"],
  issues: ["issue", "ember"],
  month: ["calendar", "blue"],
  weekend: ["sparkle", "lime"],
  kinds: ["zap", "teal"],
  uncommon: ["globe", "blue"],
  origin: ["rocket", "magenta"],
  trophies: ["trophy", "ember"],
  persona: ["sparkle", "violet"],
  created: ["repo", "lime"],
  stars: ["star", "ember"],
  quiet: ["sparkle", "violet"],
};

/** Mini skies, in turn, so neighbouring cards never share a background. */
const CARD_SKIES: SkyVariant[] = [
  "nebula",
  "arcs",
  "planet",
  "aurora",
  "spotlight",
];
export const cardLook = (index: number): SkyLook => ({
  sky: CARD_SKIES[index % CARD_SKIES.length],
  hue: SKY_HUES[(index * 2 + 1) % SKY_HUES.length],
});

const randomScene = (): SceneName =>
  BENTO_POOL[Math.floor(Math.random() * BENTO_POOL.length)];

/** A small screen, or no pointer to wake a card with. */
const NO_HOVER = "(max-width: 639px), (hover: none)";

function subscribeNoHover(onChange: () => void) {
  const media = window.matchMedia(NO_HOVER);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useNoHover(): boolean {
  return useSyncExternalStore(
    subscribeNoHover,
    () => window.matchMedia(NO_HOVER).matches,
    () => false,
  );
}

/**
 * Every point of a year as a bento of recap cards (design §10), one awake at a time. Shared by
 * the recap after the story and by the head to head's profile details. With `rail` (the recap),
 * a phone shows it as two rows swiped from left to right, every card in colour.
 */
export function RecapBento({
  stats,
  label,
  className = "grid grid-flow-dense grid-cols-2 gap-4 lg:grid-cols-4",
  rail = false,
}: {
  stats: WrappedStats;
  label: string;
  className?: string;
  rail?: boolean;
}) {
  const lit = useNoHover() && rail;
  const t = useTranslations("Replay");
  const tone = useTranslations("Slides.time");
  const format = useFormatter();
  const kindName = useKindNames();
  const personaName = usePersonaName(stats.persona?.id ?? null);
  const reduced = usePrefersReducedMotion();
  const [hover, setHover] = useState<{ id: string; scene: SceneName } | null>(
    null,
  );
  const wake = (id: string) =>
    setHover((current) =>
      current?.id === id ? current : { id, scene: randomScene() },
    );
  const cards = buildRecapCards(stats, t, format, {
    kindName,
    personaName,
    tone: (id) => tone(id),
    quiet: t("quiet"),
  });

  return (
    <section
      aria-label={label}
      className={rail ? `recap-rail ${className}` : className}
    >
      {cards.map((card, index) => {
        const [icon, assetTone] = ICON[card.id] ?? ["sparkle", "violet"];
        const awake = hover?.id === card.id;
        return (
          <BentoRecapCard
            key={card.id}
            card={card}
            look={cardLook(index)}
            icon={icon}
            tone={assetTone}
            awake={awake}
            scene={awake ? (card.scene ?? hover.scene) : undefined}
            reduced={reduced}
            alwaysLit={lit}
            onWake={() => wake(card.id)}
            onSleep={() =>
              setHover((current) => (current?.id === card.id ? null : current))
            }
          />
        );
      })}
    </section>
  );
}

function useKindNames() {
  const t = useTranslations("Slides.kinds.names");
  return (id: ProjectKind) =>
    ({
      interface: t("interface"),
      mobile: t("mobile"),
      systems: t("systems"),
      lab: t("lab"),
      games: t("games"),
      chain: t("chain"),
      words: t("words"),
      other: t("other"),
    })[id];
}

function usePersonaName(id: PersonaId | null) {
  const t = useTranslations("Slides.persona.names");
  if (!id) return null;
  const names = {
    "night-owl": t("night-owl"),
    "early-bird": t("early-bird"),
    marathoner: t("marathoner"),
    "weekend-warrior": t("weekend-warrior"),
    guardian: t("guardian"),
    polyglot: t("polyglot"),
    builder: t("builder"),
    metronome: t("metronome"),
    sprinter: t("sprinter"),
    comeback: t("comeback"),
    collaborator: t("collaborator"),
    explorer: t("explorer"),
    minimalist: t("minimalist"),
  };
  return names[id];
}
