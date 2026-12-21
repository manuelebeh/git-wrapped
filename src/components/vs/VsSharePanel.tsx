"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { HUE_INK, type VsFormat } from "@/components/card/vs-content";
import { vsCardPath } from "@/components/card/vs-url";
import { ImageLens } from "@/components/intro/ImageLens";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import { SKY_HUES, type SkyHue } from "@/lib/design/sky";

const FORMATS: { id: VsFormat; ratio: number; size: string }[] = [
  { id: "story", ratio: 9 / 16, size: "9:16 · 1080×1920" },
  { id: "square", ratio: 1, size: "1:1 · 1080×1080" },
  { id: "wide", ratio: 4 / 3, size: "4:3 · 1440×1080" },
];

/** Where each network takes a link and a line of text. */
const NETWORKS: {
  name: string;
  url: (link: string, text: string) => string;
}[] = [
  {
    name: "X",
    url: (link, text) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`,
  },
  {
    name: "Facebook",
    url: (link) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
  },
  {
    name: "LinkedIn",
    url: (link) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`,
  },
  {
    name: "WhatsApp",
    url: (link, text) =>
      `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`,
  },
  {
    name: "Reddit",
    url: (link, text) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(link)}&title=${encodeURIComponent(text)}`,
  },
  {
    name: "Threads",
    url: (link, text) =>
      `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${link}`)}`,
  },
];

const PILL =
  "type-text inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-key focus-visible:outline-offset-2";

// The share panel (docs/design.md §10): pick a colour and a size, see the card under the edge
// lens, then save the clean image or post the link.
export function VsSharePanel({
  left,
  right,
  year,
  siteUrl,
}: {
  left: string;
  right: string;
  year: number;
  /** The site's origin as the server knows it, so the links work before hydration. */
  siteUrl: string;
}) {
  const t = useTranslations("Vs.share");
  const locale = useLocale() as Locale;
  const [format, setFormat] = useState<VsFormat>("wide");
  const [hue, setHue] = useState<SkyHue>("blue");
  const [copied, setCopied] = useState(false);
  // The address bar's origin wins once known (a custom domain, a preview deployment).
  const [origin, setOrigin] = useState(siteUrl);

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const current = FORMATS.find((item) => item.id === format) ?? FORMATS[2];
  const image = vsCardPath(locale, left, right, format, hue);
  const link = new URL(
    localizedPath(locale, `/vs/${left}/${right}`),
    origin,
  ).toString();
  const text = t("text", { left, right, year });

  async function send() {
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setCopied(true);
      }
    } catch {
      // A closed share sheet is not an error.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-labelledby="share-title"
      className="mx-auto flex w-full max-w-xl flex-col gap-6 rounded-[2rem] border border-white/15 bg-white/[0.04] p-5 backdrop-blur-sm sm:p-8"
    >
      <div className="text-center">
        <h2
          id="share-title"
          className="type-display text-2xl text-white sm:text-3xl"
        >
          {t("title")}
        </h2>
        <p className="type-text mt-2 text-white/65">{t("hint")}</p>
      </div>

      <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10">
        <ImageLens
          src={image}
          alt={t("previewAlt", { left, right, year })}
          className="mx-auto rounded-xl bg-ground"
          style={{
            aspectRatio: String(current.ratio),
            // A tall story is capped by the screen height.
            width: `min(100%, calc(62vh * ${current.ratio}))`,
          }}
        />
      </div>

      <fieldset className="flex min-w-0 flex-wrap justify-center gap-3">
        <legend className="sr-only">{t("hueLabel")}</legend>
        {SKY_HUES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={hue === option}
            aria-label={t(`hue.${option}`)}
            onClick={() => setHue(option)}
            className={`size-9 rounded-full ring-offset-2 ring-offset-ground transition focus-visible:outline-2 focus-visible:outline-white ${
              hue === option
                ? "scale-110 ring-2 ring-white"
                : "ring-1 ring-white/30"
            }`}
            style={{
              backgroundImage: `radial-gradient(circle at 30% 28%, rgba(255,255,255,0.55), ${HUE_INK[option]} 60%)`,
            }}
          />
        ))}
      </fieldset>

      <fieldset className="grid min-w-0 grid-cols-3 gap-2">
        <legend className="sr-only">{t("formatLabel")}</legend>
        {FORMATS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={format === item.id}
            onClick={() => setFormat(item.id)}
            className={`type-text flex flex-col items-center rounded-2xl border px-2 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-key focus-visible:outline-offset-2 ${
              format === item.id
                ? "border-white bg-white text-ground"
                : "border-white/30 bg-transparent text-white hover:border-white/60"
            }`}
          >
            {t(`formats.${item.id}`)}
            <span
              className={`mt-0.5 text-[0.65rem] font-normal ${
                format === item.id ? "text-ground/70" : "text-white/55"
              }`}
            >
              {item.size}
            </span>
          </button>
        ))}
      </fieldset>

      <a
        href={image}
        download={`git-wrapped-vs-${left}-${right}-${format}.png`}
        className={`${PILL} bg-white py-3.5 text-base text-ground hover:bg-white/90`}
      >
        {t("download", { format: t(`formats.${current.id}`).toLowerCase() })}
      </a>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={send}
          className={`${PILL} border border-white/40 text-white hover:border-white`}
        >
          {t("send")}
        </button>
        <button
          type="button"
          onClick={copy}
          className={`${PILL} bg-key text-ground hover:brightness-110`}
        >
          {copied ? t("copied") : t("copy")}
        </button>
      </div>

      <ul aria-label={t("networks")} className="grid grid-cols-3 gap-2">
        {NETWORKS.map((network) => (
          <li key={network.name}>
            <a
              href={network.url(link, text)}
              target="_blank"
              rel="noreferrer"
              className={`${PILL} w-full border border-white/25 text-white hover:border-white/60`}
            >
              {network.name}
              <span className="sr-only"> {t("newTab")}</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="sr-only" aria-live="polite">
        {copied ? t("copied") : ""}
      </p>
    </section>
  );
}
