"use client";

import { useTranslations } from "next-intl";
import { SKY_HUES, type SkyHue } from "@/lib/design/sky";
import { HUE_INK } from "./vs-content";

// The colour of a card's background, one dot per sky hue (docs/design.md §5): under the share
// card (§13) and in the head to head's share panel (§11).
export function HuePicker({
  value,
  onChange,
}: {
  value: SkyHue;
  onChange: (hue: SkyHue) => void;
}) {
  const t = useTranslations("Vs.share");
  return (
    <fieldset className="flex min-w-0 flex-wrap justify-center gap-3">
      <legend className="sr-only">{t("hueLabel")}</legend>
      {SKY_HUES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-label={t(`hue.${option}`)}
          onClick={() => onChange(option)}
          className={`size-9 rounded-full ring-offset-2 ring-offset-ground transition focus-visible:outline-2 focus-visible:outline-white ${
            value === option
              ? "scale-110 ring-2 ring-white"
              : "ring-1 ring-white/30"
          }`}
          style={{
            backgroundImage: `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.55), ${HUE_INK[option]} 60%)`,
          }}
        />
      ))}
    </fieldset>
  );
}
