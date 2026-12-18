"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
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

/**
 * Every point of a year as a bento of recap cards (design §7), one awake at a time. Shared by
 * the recap after the story and by the head to head's profile details.
 */
export function RecapBento({
  stats,
  label,
  className = "grid grid-flow-dense grid-cols-2 gap-4 lg:grid-cols-4",
}: {
  stats: WrappedStats;
  label: string;
  className?: string;
}) {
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
    <section aria-label={label} className={className}>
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
