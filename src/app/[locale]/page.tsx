import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AboutDialog } from "@/components/landing/AboutDialog";
import { Backdrop } from "@/components/landing/Backdrop";
import { Community } from "@/components/landing/Community";
import { Enter } from "@/components/landing/Enter";
import { HeroSolids } from "@/components/landing/HeroSolids";
import { LocaleSwitcher } from "@/components/landing/LocaleSwitcher";
import { previewSlides } from "@/components/landing/preview-slides";
import { StoryPreview } from "@/components/landing/StoryPreview";
import { WrappedForm } from "@/components/landing/WrappedForm";
import { ASSET_TAGS } from "@/components/story/InlineAsset";
import { routing } from "@/i18n/routing";
import { localizedAlternates, localizedPath } from "@/i18n/seo";
import { currentYear, FIRST_YEAR } from "@/lib/year";

const GITHUB_PROFILE_SETTINGS = "https://github.com/settings/profile";

/** Years offered by the form, current first. Cached, so the landing stays prerendered. */
async function formYears(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  const years: number[] = [];
  for (let year = currentYear(); year >= FIRST_YEAR; year--) years.push(year);
  return years;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const title = t("homeTitle");
  const description = t("siteDescription");
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/"),
    // The preview image comes with the landing design (#53).
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: localizedPath(locale, "/"),
    },
    twitter: { card: "summary", title, description },
  };
}

/** The link to GitHub's profile settings, in the private contributions tips. */
const settingsLink = (chunks: ReactNode) => (
  <a
    href={GITHUB_PROFILE_SETTINGS}
    className="text-white underline decoration-key/60 underline-offset-4 transition-colors hover:decoration-key"
    target="_blank"
    rel="noreferrer"
  >
    {chunks}
  </a>
);

/** One column grid shared by the bar, the hero and the footer, so their edges line up. */
const WRAP = "mx-auto w-full max-w-[100rem] px-6 lg:px-12 2xl:px-16";

// Landing: username and year, and how to include private contributions (US-01, US-02).
// One screen: the pitch and the form beside a preview of the story itself, then a quiet
// footer. Provisional premium look, built on the existing tokens only; the final look is
// JP's (#62).
export default async function HomePage() {
  const [t, tControls, years] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Story.controls"),
    formYears(),
  ]);
  const slides = await previewSlides(years[0]);
  const trust = ["trustPublic", "trustAccount", "trustCookie"] as const;
  return (
    <>
      <Backdrop />
      <div className="flex min-h-dvh flex-col overflow-x-clip">
        <header
          className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-6`}
        >
          <p className="type-display text-base text-white">
            {t("eyebrow", { year: years[0] })}
          </p>
          <Community />
        </header>

        <main
          className={`${WRAP} grid flex-1 grid-cols-1 items-center gap-14 py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14 lg:py-6 xl:gap-32`}
        >
          <div className="flex flex-col gap-8">
            <Enter>
              <h1 className="type-display text-balance text-5xl text-white sm:text-7xl xl:text-[6.25rem] 2xl:text-[7.5rem] lg:leading-[1.02]">
                {t.rich("title", ASSET_TAGS)}
              </h1>
            </Enter>
            <Enter order={1}>
              <p className="type-text max-w-md text-pretty text-lg text-white/75 sm:text-[1.375rem] sm:leading-snug">
                {t("subtitle")}
              </p>
            </Enter>
            <Enter order={2} className="max-w-2xl">
              <WrappedForm years={years} />
            </Enter>
            <Enter order={3}>
              <ul className="type-text flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
                {trust.map((key) => (
                  <li key={key} className="inline-flex items-center gap-2">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="size-4 text-white/60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                    {t(key)}
                  </li>
                ))}
              </ul>
              <p className="type-text mt-3 text-sm text-white/60">
                {t.rich("privateTipShort", { link: settingsLink })}
              </p>
            </Enter>
          </div>

          <Enter
            order={2}
            className="relative mx-auto w-[min(78vw,320px)] lg:w-[min(300px,calc((100dvh-14rem)*9/16))] xl:w-[min(400px,calc((100dvh-14rem)*9/16))]"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-10 -z-20 rounded-full bg-sky-2/30 blur-3xl"
            />
            <HeroSolids />
            <StoryPreview
              slides={slides}
              label={t("previewLabel")}
              pauseLabel={tControls("pause")}
              playLabel={tControls("play")}
            />
          </Enter>
        </main>

        <footer className={WRAP}>
          <div className="flex items-center justify-between gap-4 border-white/10 border-t py-2">
            <AboutDialog title={t("aboutTitle")} closeLabel={t("aboutClose")}>
              <p className="text-pretty">{t("about")}</p>
              <p className="text-pretty">
                {t.rich("privateContributionsTip", { link: settingsLink })}
              </p>
            </AboutDialog>
            <LocaleSwitcher />
          </div>
        </footer>
      </div>
    </>
  );
}
