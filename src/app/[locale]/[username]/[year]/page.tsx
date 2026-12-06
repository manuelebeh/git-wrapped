import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ErrorPage } from "@/components/ErrorPage";
import { previewSlides } from "@/components/story/preview-slides";
import { Story } from "@/components/story/Story";
import { StoryFrame } from "@/components/story/StoryFrame";
import { Link, redirect } from "@/i18n/navigation";
import { fetchWrapped } from "@/lib/github/fetch-wrapped";
import { computeStats } from "@/lib/stats/compute";
import { isValidUsername } from "@/lib/username";
import { checkYear, resolveYear } from "@/lib/year";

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
    return redirect({ href: `/${username}/${quick.redirectTo}`, locale });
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
        action={<Link href={`/${username}/${year}`}>{t("error.retry")}</Link>}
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
    return redirect({ href: `/${username}/${resolved.redirectTo}`, locale });
  }
  const stats = computeStats(result.data, null);
  const story = await getTranslations("Story");
  return (
    <StoryFrame>
      <Story
        slides={await previewSlides(stats, result.data)}
        login={stats.username}
        avatarUrl={stats.avatarUrl}
        title={story("title", { username: stats.username, year })}
      />
    </StoryFrame>
  );
}
