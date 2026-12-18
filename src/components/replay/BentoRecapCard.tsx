"use client";

import { useState } from "react";
import { CopilotSky, type SkyLook } from "@/components/backdrop/CopilotSky";
import {
  type AssetIcon,
  type AssetTone,
  InlineAsset,
} from "@/components/story/InlineAsset";
import type { SceneName } from "@/components/three/scenes";
import { Universe3D } from "@/components/three/Universe3D";
import type { RecapCard, RecapSize } from "./recap-cards";

const SIZE_CLASS: Record<RecapSize, string> = {
  hero: "col-span-2 row-span-2 min-h-80",
  wide: "col-span-2 min-h-44",
  cell: "col-span-1 min-h-40",
};

const SCENE_CLASS: Record<RecapSize, string> = {
  hero: "absolute -right-[10%] -bottom-[12%] aspect-square w-[78%]",
  wide: "absolute -right-[2%] top-1/2 aspect-square h-[150%] -translate-y-1/2",
  cell: "absolute -right-[16%] -bottom-[20%] aspect-square w-[68%]",
};

/**
 * A recap card (design §7). At rest it is a dark glass: only the rim shines and the small
 * decorations inside (the label pill, the inner frame, the divider) draw their hairline
 * borders. Awake (hover, keyboard focus or a tap), the card fills: its mini sky fades in, its 3D
 * solid rises, the rim lights up and the hairlines melt away.
 */
export function BentoRecapCard({
  card,
  look,
  icon,
  tone,
  awake,
  scene,
  reduced,
  onWake,
  onSleep,
}: {
  card: RecapCard;
  look: SkyLook;
  icon: AssetIcon;
  tone: AssetTone;
  awake: boolean;
  /** The solid shown while awake. */
  scene?: SceneName;
  reduced: boolean;
  onWake: () => void;
  onSleep: () => void;
}) {
  // The sky mounts the first time the card wakes, then only fades in and out.
  const [skyMounted, setSkyMounted] = useState(false);
  if (awake && !skyMounted) setSkyMounted(true);
  const withScene = awake && scene;

  return (
    <article
      data-chapter={card.chapter}
      data-awake={awake || undefined}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: focus wakes the card like a hover
      tabIndex={0}
      onPointerEnter={onWake}
      onPointerLeave={(event) => {
        // A lifted finger leaves at once: a tapped card stays awake.
        if (event.pointerType === "touch") return;
        onSleep();
      }}
      onFocus={onWake}
      onBlur={onSleep}
      className={`recap-card group relative overflow-hidden rounded-3xl p-px outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1 ${SIZE_CLASS[card.size]}`}
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1px)] bg-ground p-6">
        {skyMounted ? (
          <div
            aria-hidden="true"
            className="recap-sky pointer-events-none absolute inset-0"
          >
            <CopilotSky
              sky={look.sky}
              hue={look.hue}
              grain={false}
              paused={reduced || !awake}
            />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_11_30/0.55),transparent_55%)]" />
          </div>
        ) : null}
        <span
          aria-hidden="true"
          className="recap-decor pointer-events-none absolute inset-2 rounded-[1.1rem] border border-white/10"
        />
        {withScene ? (
          <Universe3D
            key={scene}
            scene={scene}
            reduced={reduced}
            excited={Boolean(card.scene)}
            className={`${SCENE_CLASS[card.size]} recap-solid`}
          />
        ) : null}
        <p className="type-text relative flex items-center gap-2 self-start text-sm font-semibold text-white/60">
          <span className="recap-decor-pill flex items-center gap-2 rounded-full border border-white/15 py-1 pr-3 pl-1.5">
            <span className="text-xl leading-none">
              <InlineAsset
                icon={icon}
                tone={tone}
                shape="orb"
                className="m-0"
              />
            </span>
            {card.label}
          </span>
        </p>
        <p
          className={`type-display relative mt-3 text-balance text-white ${
            card.size === "hero"
              ? "text-[clamp(3.2rem,8vw,6.5rem)] leading-none"
              : "text-[clamp(1.6rem,3vw,2.4rem)] leading-tight"
          } ${withScene && card.size !== "hero" ? "max-w-[60%]" : ""}`}
        >
          {card.value}
        </p>
        {card.detail ? (
          <p
            className={`type-text recap-decor-rule relative mt-auto border-white/10 border-t pt-3 text-sm text-white/50 ${
              withScene ? "max-w-[58%]" : "max-w-prose"
            }`}
          >
            {card.detail}
          </p>
        ) : null}
      </div>
    </article>
  );
}
