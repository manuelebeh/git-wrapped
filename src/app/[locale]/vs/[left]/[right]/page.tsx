import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  type AbstractIntlMessages,
  hasLocale,
  NextIntlClientProvider,
} from "next-intl";
import { getFormatter, getMessages, getTranslations } from "next-intl/server";
import { VS_FORMATS } from "@/components/card/vs-content";
import { vsCardPath } from "@/components/card/vs-url";
import { ErrorPage } from "@/components/ErrorPage";
import { RetryButton } from "@/components/RetryButton";
import { VsShow } from "@/components/vs/VsShow";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { pickMessages } from "@/i18n/pick-messages";
import { type Locale, routing } from "@/i18n/routing";
import { localizedAlternates, localizedPath } from "@/i18n/seo";
import { fetchWrapped } from "@/lib/github/fetch-wrapped";
import { siteUrl } from "@/lib/site";
import { computeStats } from "@/lib/stats/compute";
import { isValidUsername } from "@/lib/username";
import { vsYear } from "@/lib/year";

/** Open Graph locale names of the site's locales. */
const OG_LOCALES = {
  en: "en_US",
  fr: "fr_FR",
  de: "de_DE",
  es: "es_ES",
  it: "it_IT",
  "pt-BR": "pt_BR",
} as const satisfies Record<Locale, string>;

/** Link preview of a head to head: the wide share card, in the link's locale. */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/vs/[left]/[right]">): Promise<Metadata> {
  const { locale, left: leftParam, right: rightParam } = await params;
  if (
    !hasLocale(routing.locales, locale) ||
    !isValidUsername(leftParam) ||
    !isValidUsername(rightParam) ||
    leftParam.toLowerCase() === rightParam.toLowerCase()
  ) {
    return {};
  }
  await connection();
  const year = vsYear();
  const [leftResult, rightResult] = await Promise.all([
    fetchWrapped(leftParam, year),
    fetchWrapped(rightParam, year),
  ]);
  if (leftResult.status !== "ok" || rightResult.status !== "ok") {
    return {};
  }
  const left = leftResult.data.login;
  const right = rightResult.data.login;
  const values = { left, right, year };
  const t = await getTranslations({ locale, namespace: "Vs.metadata" });
  const title = t("title", values);
  const description = t("description", values);
  const href = `/vs/${left}/${right}`;
  const image = {
    url: vsCardPath(locale, left, right, "link"),
    width: VS_FORMATS.link.width,
    height: VS_FORMATS.link.height,
    alt: t("imageAlt", values),
  };
  return {
    title,
    description,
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

// Head to head: the current year of two people, side by side (docs/design.md §10). Public GitHub
// data, read with the server token and cached like a Wrapped.
export default async function VsPage({
  params,
}: PageProps<"/[locale]/vs/[left]/[right]">) {
  const { locale, left: leftParam, right: rightParam } = await params;
  if (!isValidUsername(leftParam) || !isValidUsername(rightParam)) notFound();
  // Before any answer: the metadata is per request (connection), so the body must be too, or
  // Next blocks the metadata of a body it could prerender (the same-login page below).
  await connection();
  const [t, tVs] = await Promise.all([
    getTranslations("Errors"),
    getTranslations("Vs"),
  ]);
  const home = <Link href="/">{t("backHome")}</Link>;
  if (leftParam.toLowerCase() === rightParam.toLowerCase()) {
    return (
      <ErrorPage title={tVs("sameUser.title")} action={home}>
        {tVs("sameUser.message")}
      </ErrorPage>
    );
  }
  const year = vsYear();

  const [format, leftResult, rightResult] = await Promise.all([
    getFormatter(),
    fetchWrapped(leftParam, year),
    fetchWrapped(rightParam, year),
  ]);

  const results = [
    [leftParam, leftResult],
    [rightParam, rightResult],
  ] as const;
  for (const [username, result] of results) {
    if (result.status === "not-found") {
      // Say which of the two is unknown: the generic page would leave people guessing.
      return (
        <ErrorPage title={t("notFound.title")} action={home}>
          {tVs("notFound", { login: username })}
        </ErrorPage>
      );
    }
    if (result.status === "organization") {
      return (
        <ErrorPage title={t("organization.title")} action={home}>
          {t("organization.message", { username })}
        </ErrorPage>
      );
    }
    if (result.status === "rate-limited") {
      return (
        <ErrorPage title={t("rateLimited.title")} action={home}>
          {t("rateLimited.message", {
            time: format.relativeTime(new Date(result.resetAt), new Date()),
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
  }
  if (leftResult.status !== "ok" || rightResult.status !== "ok") notFound();
  // One URL per pair, in GitHub's own spelling of the logins (/vs/Octocat/… → /vs/octocat/…).
  const { login: left } = leftResult.data;
  const { login: right } = rightResult.data;
  if (left !== leftParam || right !== rightParam) {
    return permanentRedirect({ href: `/vs/${left}/${right}`, locale });
  }

  const messages = await getMessages();
  const slidesMessages = messages.Slides as Record<string, unknown>;
  const clientMessages = {
    ...pickMessages(messages, ["Vs", "Replay", "Story", "Errors"]),
    Slides: pickMessages(slidesMessages, ["time", "kinds", "persona"]),
  } as AbstractIntlMessages;
  return (
    <NextIntlClientProvider messages={clientMessages}>
      <VsShow
        year={year}
        left={computeStats(leftResult.data, null)}
        right={computeStats(rightResult.data, null)}
        siteUrl={siteUrl()}
      />
    </NextIntlClientProvider>
  );
}
