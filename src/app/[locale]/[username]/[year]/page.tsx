import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  type AbstractIntlMessages,
  hasLocale,
  NextIntlClientProvider,
} from "next-intl";
import {
  getFormatter,
  getLocale,
  getMessages,
  getTranslations,
} from "next-intl/server";
import { cardPath } from "@/components/card/card-url";
import { ErrorPage } from "@/components/ErrorPage";
import { IntroGate } from "@/components/intro/IntroProvider";
import { RetryButton } from "@/components/RetryButton";
import { WrappedShow } from "@/components/replay/WrappedShow";
import { buildSlides } from "@/components/story/slides";
import { Link, permanentRedirect, redirect } from "@/i18n/navigation";
import { pickMessages } from "@/i18n/pick-messages";
import { type Locale, routing } from "@/i18n/routing";
import { localizedAlternates, localizedPath } from "@/i18n/seo";
import { fetchCommitSample, fetchWrapped } from "@/lib/github/fetch-wrapped";
import { computeStats, computeStatsWithSample } from "@/lib/stats/compute";
import { isValidUsername } from "@/lib/username";
import { checkYear, resolveYear } from "@/lib/year";

/** Open Graph locale names of the site's locales. */
const OG_LOCALES = {
  en: "en_US",
  fr: "fr_FR",
  de: "de_DE",
  es: "es_ES",
  it: "it_IT",
  "pt-BR": "pt_BR",
} as const satisfies Record<Locale, string>;

/**
 * Link preview of a shared Wrapped (US-13): title, description and the 1.91:1 share card, in
 * the link's locale. Link preview bots get it in the head (Next's blocking metadata for bots).
 * A Wrapped that cannot be shown keeps the site's metadata.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/[username]/[year]">): Promise<Metadata> {
  const { locale, username, year: yearParam } = await params;
  if (!isValidUsername(username) || !hasLocale(routing.locales, locale)) {
    return {};
  }
  await connection();
  const now = new Date();
  const quick = checkYear(yearParam, now);
  if ("redirectTo" in quick) return {};
  const result = await fetchWrapped(username, quick.year);
  if (result.status !== "ok") return {};
  const resolved = resolveYear(yearParam, {
    createdAt: result.data.createdAt,
    now,
  });
  if ("redirectTo" in resolved) return {};

  const stats = computeStats(result.data, null);
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const login = stats.username;
  const values = {
    username: login,
    year: stats.year,
    count: stats.totals.contributions,
    progress: stats.inProgress ? "yes" : "no",
  };
  const title = t("title", values);
  const description =
    stats.totals.contributions === 0
      ? t("quietDescription", values)
      : t("description", values);
  const href = `/${login}/${stats.year}`;
  const image = {
    url: cardPath(locale, login, stats.year, "link"),
    width: 1200,
    height: 630,
    alt: t("imageAlt", values),
  };
  return {
    title,
    description,
    // Out of search results: a Wrapped is shared by link, not found by a search for a name.
    robots: { index: false, follow: true },
    alternates: localizedAlternates(locale, href),
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: localizedPath(locale, href),
      locale: OG_LOCALES[locale],
      alternateLocale: routing.locales
        .filter((other) => other !== locale)
        .map((other) => OG_LOCALES[other]),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

// The Wrapped: public GitHub data, read with the server token and cached (docs/architecture.md §4).
export default async function WrappedPage({
  params,
}: PageProps<"/[locale]/[username]/[year]">) {
  const { username, year: yearParam } = await params;
  const locale = await getLocale();

  // Cheap checks first: no GitHub call for an invalid login or an impossible year.
  if (!isValidUsername(username)) notFound();
  // The valid years depend on the request time: read it at request time (Cache Components).
  await connection();
  const now = new Date();
  const quick = checkYear(yearParam, now);
  if ("redirectTo" in quick) {
    return (quick.permanent ? permanentRedirect : redirect)({
      href: `/${username}/${quick.redirectTo}`,
      locale,
    });
  }
  const year = quick.year;

  const result = await fetchWrapped(username, year);
  const t = await getTranslations("Errors");
  const home = <Link href="/">{t("backHome")}</Link>;

  if (result.status === "not-found") notFound();
  if (result.status === "organization") {
    return (
      <ErrorPage title={t("organization.title")} action={home}>
        {t("organization.message", { username })}
      </ErrorPage>
    );
  }
  if (result.status === "rate-limited") {
    const format = await getFormatter();
    return (
      <ErrorPage title={t("rateLimited.title")} action={home}>
        {t("rateLimited.message", {
          // Relative ("in 12 minutes"): the server's time zone is not the reader's.
          time: format.relativeTime(new Date(result.resetAt), now),
        })}
      </ErrorPage>
    );
  }
  if (result.status === "error") {
    return (
      <ErrorPage
        title={t("error.title")}
        action={<RetryButton label={t("error.retry")} />}
      >
        {t("error.message")}
      </ErrorPage>
    );
  }

  const resolved = resolveYear(yearParam, {
    createdAt: result.data.createdAt,
    now,
  });
  if ("redirectTo" in resolved) {
    return (resolved.permanent ? permanentRedirect : redirect)({
      href: `/${result.data.login}/${resolved.redirectTo}`,
      locale,
    });
  }
  // One URL per Wrapped, in GitHub's own spelling of the login (/OCTOCAT/2025 → /octocat/2025).
  if (result.data.login !== username) {
    return permanentRedirect({
      href: `/${result.data.login}/${year}`,
      locale,
    });
  }
  const stats = computeStats(result.data, null);
  // Not awaited: the story starts at once.
  const persona = fetchCommitSample(result.data).then(
    (sample) => computeStatsWithSample(result.data, sample).persona,
  );
  const [story, messages] = await Promise.all([
    getTranslations("Story"),
    getMessages(),
  ]);
  const vsMessages = messages.Vs as Record<string, unknown>;
  const clientMessages = {
    ...pickMessages(messages, ["Story", "Slides", "Card", "Replay", "Errors"]),
    Vs: { share: vsMessages.share },
  } as AbstractIntlMessages;
  return (
    <NextIntlClientProvider messages={clientMessages}>
      <IntroGate>
        <WrappedShow
          slides={await buildSlides(stats, result.data)}
          stats={stats}
          persona={persona}
          login={stats.username}
          avatarUrl={stats.avatarUrl}
          title={story("title", { username: stats.username, year })}
        />
      </IntroGate>
    </NextIntlClientProvider>
  );
}
