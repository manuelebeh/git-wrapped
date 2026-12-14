import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { createFormatter, createTranslator, hasLocale } from "next-intl";
import { cardContent, fallbackContent } from "@/components/card/card-content";
import { CARD_FONTS } from "@/components/card/fonts";
import { personaArt } from "@/components/card/persona-art";
import {
  CARD_FORMATS,
  type CardFormat,
  FallbackCard,
  ShareCard,
} from "@/components/card/ShareCard";
import { routing } from "@/i18n/routing";
import { fetchCommitSample, fetchWrapped } from "@/lib/github/fetch-wrapped";
import { computeStatsWithSample } from "@/lib/stats/compute";
import { isValidUsername } from "@/lib/username";
import { checkYear, resolveYear } from "@/lib/year";

// The share card as a PNG (US-13): /api/og/{locale}/{username}/{year}/{story|link}.
// Public data only (NFR-01), from the same cache as the story, with the persona chosen
// with the commit sample, so the card matches the story. Never an error page: a Wrapped
// that cannot be shown gets the plain fallback card.

/** A Wrapped's card: like its data, cached for hours (docs/architecture.md §5). */
const CACHED =
  "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
/** The fallback card: retried soon, like a rate limit or an unknown login. */
const SHORT = "public, max-age=60, s-maxage=60";

const AVATAR_HOST = "avatars.githubusercontent.com";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/og/[locale]/[username]/[year]/[format]">,
) {
  const { locale, username, year: yearParam, format } = await params;
  if (!hasLocale(routing.locales, locale) || !isFormat(format)) {
    return new Response("Not found", { status: 404 });
  }
  const size = CARD_FORMATS[format];
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = createTranslator({ locale, messages });

  const fallback = (status: number) =>
    new ImageResponse(<FallbackCard {...fallbackContent(t)} />, {
      ...size,
      fonts: [...CARD_FONTS],
      status,
      headers: { "Cache-Control": SHORT },
    });

  if (!isValidUsername(username)) return fallback(404);
  // The valid years depend on the request time (Cache Components).
  await connection();
  const now = new Date();
  const quick = checkYear(yearParam, now);
  if ("redirectTo" in quick) return fallback(404);

  const result = await fetchWrapped(username, quick.year);
  if (result.status === "not-found" || result.status === "organization") {
    return fallback(404);
  }
  if (result.status !== "ok") return fallback(503);
  const resolved = resolveYear(yearParam, {
    createdAt: result.data.createdAt,
    now,
  });
  if ("redirectTo" in resolved) return fallback(404);

  const [sample, avatar] = await Promise.all([
    fetchCommitSample(result.data),
    loadAvatar(result.data.avatarUrl),
  ]);
  const stats = computeStatsWithSample(result.data, sample);
  const content = cardContent(stats, t, createFormatter({ locale }));
  const art = content.persona ? await personaArt(content.persona.id) : null;
  return new ImageResponse(
    <ShareCard content={content} avatar={avatar} art={art} format={format} />,
    {
      ...size,
      fonts: [...CARD_FONTS],
      headers: { "Cache-Control": CACHED },
    },
  );
}

function isFormat(value: string): value is CardFormat {
  return Object.hasOwn(CARD_FORMATS, value);
}

/**
 * The avatar as a data URL, so a slow or failed download leaves the card without it instead
 * of failing the image. Only from GitHub's avatar host.
 */
async function loadAvatar(url: string): Promise<string | null> {
  try {
    const avatar = new URL(url);
    if (avatar.protocol !== "https:" || avatar.hostname !== AVATAR_HOST) {
      return null;
    }
    avatar.searchParams.set("s", "240");
    const response = await fetch(avatar, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/png";
    if (!type.startsWith("image/")) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
