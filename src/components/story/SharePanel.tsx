"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import type { Key } from "@/lib/design/chapters";
import { sound } from "@/lib/sound/engine";
import { Reveal } from "./primitives";

// The summary slide's card and share buttons (US-13, docs/design.md §4). Provisional look
// with the design tokens until the card is designed (#43).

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
  imageUrl,
  alt,
  fileName,
  title,
  headline,
}: {
  colour: Key;
  login: string;
  year: number;
  /** The 9:16 share card. */
  imageUrl: string;
  /** What the card shows, for screen readers. */
  alt: string;
  fileName: string;
  /** The title of the shared link. */
  title: string;
  headline: string;
}) {
  const t = useTranslations("Slides.summary");
  const locale = useLocale();
  const canShare = useCanShare();
  const [copied, setCopied] = useState(false);
  // Fetched ahead: Safari opens the share sheet only right after the tap, not after a fetch.
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!canShare) return;
    let cancelled = false;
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
    "type-text text-body w-[64cqw] whitespace-nowrap rounded-full py-[2.4cqw] text-center font-bold";
  // White is for controls (design §1): a white pill, and glass for the others.
  const primary = `${pill} bg-white text-ground`;
  const secondary = `${pill} border-[0.4cqw] border-white/25 bg-white/10 text-white backdrop-blur-md`;

  return (
    <div
      data-key={colour}
      className="flex w-full flex-col items-center text-white"
    >
      <Reveal>
        <h2 className="type-display-light text-headline text-center text-balance">
          {headline}
        </h2>
      </Reveal>
      <Reveal order={1}>
        {/* biome-ignore lint/performance/noImgElement: a generated PNG, already sized */}
        <img
          src={imageUrl}
          alt={alt}
          width={1080}
          height={1920}
          className="mt-[4cqw] w-[46cqw] rounded-[3cqw] ring-[0.5cqw] ring-key/40"
        />
      </Reveal>
      <Reveal
        order={2}
        className="mt-[5cqw] flex flex-col items-center gap-[2cqw]"
      >
        {canShare ? (
          <button type="button" className={primary} onClick={share}>
            {t("share")}
          </button>
        ) : null}
        <button
          type="button"
          className={canShare ? secondary : primary}
          onClick={copy}
        >
          {copied ? t("copied") : t("copy")}
        </button>
        <a href={imageUrl} download={fileName} className={secondary}>
          {t("download")}
        </a>
      </Reveal>
      <p className="sr-only" aria-live="polite">
        {copied ? t("copied") : ""}
      </p>
    </div>
  );
}
