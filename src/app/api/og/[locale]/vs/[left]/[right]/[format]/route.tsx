import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { createFormatter, createTranslator, hasLocale } from "next-intl";
import { fallbackContent } from "@/components/card/card-content";
import { CARD_FONTS } from "@/components/card/fonts";
import { VsShareCard } from "@/components/card/VsShareCard";
import {
  VS_FORMATS,
  type VsFormat,
  vsCardContent,
} from "@/components/card/vs-content";
import { readVsCardSearch } from "@/components/card/vs-url";
import { routing } from "@/i18n/routing";
import { loadAvatar } from "@/lib/github/avatar";
import { fetchWrapped } from "@/lib/github/fetch-wrapped";
import { computeStats } from "@/lib/stats/compute";
import { isValidUsername } from "@/lib/username";
import { vsYear } from "@/lib/year";

// The head to head card as a PNG: /api/og/{locale}/vs/{left}/{right}/{story|square|wide|link}?hue=…&v=…
// Public data only (NFR-01), from the same cache as the Wrapped. Never an error page: a pair
// that cannot be shown gets the plain fallback card. Any other query string is redirected to the
// canonical one (vs-url.ts), so junk parameters cannot make it draw the same card again.

/** Like the data it shows: cached for hours (docs/architecture.md §5). */
const CACHED =
  "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
/** The fallback card: retried soon, like a rate limit or an unknown login. */
const SHORT = "public, max-age=60, s-maxage=60";

function isFormat(value: string): value is VsFormat {
  return Object.hasOwn(VS_FORMATS, value);
}

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/og/[locale]/vs/[left]/[right]/[format]">,
) {
  const { locale, left, right, format } = await params;
  if (!hasLocale(routing.locales, locale) || !isFormat(format)) {
    return new Response("Not found", { status: 404 });
  }
  const url = new URL(request.url);
  const { hue, canonical } = readVsCardSearch(url.searchParams);
  if (canonical) {
    url.search = canonical;
    return new Response(null, {
      status: 308,
      headers: { Location: url.pathname + url.search, "Cache-Control": CACHED },
    });
  }
  const size = VS_FORMATS[format];
  const messages = (await import(`@/messages/${locale}.json`)).default;
  const t = createTranslator({ locale, messages });

  const fallback = (status: number) =>
    new ImageResponse(<Fallback {...fallbackContent(t)} />, {
      ...size,
      fonts: [...CARD_FONTS],
      status,
      headers: { "Cache-Control": SHORT },
    });

  if (!isValidUsername(left) || !isValidUsername(right)) return fallback(404);
  if (left.toLowerCase() === right.toLowerCase()) return fallback(404);
  // The year depends on the request time (Cache Components).
  await connection();
  const year = vsYear();

  const [leftResult, rightResult] = await Promise.all([
    fetchWrapped(left, year),
    fetchWrapped(right, year),
  ]);
  if (leftResult.status === "not-found" || rightResult.status === "not-found") {
    return fallback(404);
  }
  if (
    leftResult.status === "organization" ||
    rightResult.status === "organization"
  ) {
    return fallback(404);
  }
  if (leftResult.status !== "ok" || rightResult.status !== "ok") {
    return fallback(503);
  }

  const [leftAvatar, rightAvatar] = await Promise.all([
    loadAvatar(leftResult.data.avatarUrl),
    loadAvatar(rightResult.data.avatarUrl),
  ]);
  const content = vsCardContent(
    computeStats(leftResult.data, null),
    computeStats(rightResult.data, null),
    { left: leftAvatar, right: rightAvatar },
    t,
    createFormatter({ locale }),
    hue,
  );
  return new ImageResponse(<VsShareCard content={content} format={format} />, {
    ...size,
    fonts: [...CARD_FONTS],
    headers: { "Cache-Control": CACHED },
  });
}

function Fallback({ brand, tagline }: { brand: string; tagline: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        backgroundColor: "#0a0b1e",
        color: "#ffffff",
        fontFamily: "Mona Sans",
      }}
    >
      <div style={{ display: "flex", fontSize: 72, fontWeight: 900 }}>
        {brand}
      </div>
      <div style={{ display: "flex", fontSize: 32, opacity: 0.7 }}>
        {tagline}
      </div>
    </div>
  );
}
