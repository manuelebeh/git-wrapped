"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  CardCarousel,
  type CardPreview,
  useCardChoice,
} from "@/components/card/CardCarousel";
import { HuePicker } from "@/components/card/HuePicker";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import type { Key } from "@/lib/design/chapters";
import { sound } from "@/lib/sound/engine";
import { Reveal } from "./primitives";
import { useStoryPlayback } from "./StoryContext";

// The summary slide's cards and share buttons (US-13, docs/design.md §4; the card
// itself: §13). Provisional look for JP.

const noSubscribe = () => () => {};

/** The browser has a share sheet. Read after hydration: the server never has one. */
function useCanShare() {
  return useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
}

export function SharePanel({
  colour,
  login,
  year,
  cards,
  title,
}: {
  colour: Key;
  login: string;
  year: number;
  /** The cards to swipe through, with what each shows. */
  cards: CardPreview[];
  /** The title of the shared link. */
  title: string;
}) {
  const t = useTranslations("Slides.summary");
  const locale = useLocale();
  const canShare = useCanShare();
  const [copied, setCopied] = useState(false);
  const choice = useCardChoice(cards, login, year);
  const { pause } = useStoryPlayback();
  const { image: imageUrl, fileName } = choice;
  // Fetched ahead: Safari opens the share sheet only right after the tap, not after a fetch.
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!canShare) return;
    let cancelled = false;
    // Never the previous card's picture in the share sheet.
    setFile(null);
    fetch(imageUrl)
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob || cancelled) return;
        const image = new File([blob], fileName, { type: blob.type });
        if (navigator.canShare?.({ files: [image] })) setFile(image);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canShare, imageUrl, fileName]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const link = () =>
    new URL(
      localizedPath(locale as Locale, `/${login}/${year}`),
      window.location.origin,
    ).toString();

  async function share() {
    try {
      await navigator.share({
        title,
        url: link(),
        ...(file ? { files: [file] } : {}),
      });
      sound.play("confirm");
    } catch {
      // Closed by the user, or refused: nothing to do.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      setCopied(true);
      sound.play("confirm");
    } catch {
      setCopied(false);
    }
  }

  const pill =
    "type-text whitespace-nowrap rounded-full py-[2.4cqw] text-center font-bold";
  // White is for controls (design §1): a white pill, and glass for the others.
  const primary = "bg-white text-ground";
  const secondary =
    "border-[0.4cqw] border-white/25 bg-white/10 text-white backdrop-blur-md";
  const small = `${pill} text-caption w-[31cqw]`;

  return (
    <div
      data-key={colour}
      className="flex w-full flex-col items-center text-white"
    >
      <Reveal>
        <h2 className="type-display-light text-headline text-center text-balance">
          {choice.card.title}
        </h2>
      </Reveal>
      <Reveal order={1} className="mt-[3cqw] w-[100cqw]">
        <CardCarousel
          cards={cards}
          choice={choice}
          width="46cqw"
          // The last slide must not slip away while its cards are looked through.
          onTouch={pause}
        />
      </Reveal>
      <Reveal
        order={2}
        className="mt-[2cqw] flex flex-col items-center gap-[3cqw]"
      >
        <HuePicker
          value={choice.hue}
          onChange={(picked) => {
            pause?.();
            choice.pick(picked);
          }}
        />
        {canShare ? (
          <button
            type="button"
            className={`${pill} ${primary} text-body w-[64cqw]`}
            onClick={share}
          >
            {t("share")}
          </button>
        ) : null}
        <div className="flex gap-[2cqw]">
          <button
            type="button"
            className={`${small} ${canShare ? secondary : primary}`}
            onClick={copy}
          >
            {copied ? t("copied") : t("copy")}
          </button>
          <a
            href={imageUrl}
            download={fileName}
            className={`${small} ${secondary}`}
          >
            {t("download")}
          </a>
        </div>
      </Reveal>
      <p className="sr-only" aria-live="polite">
        {copied ? t("copied") : ""}
      </p>
    </div>
  );
}
