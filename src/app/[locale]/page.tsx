import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import {
  type AbstractIntlMessages,
  hasLocale,
  NextIntlClientProvider,
} from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { LogoSplash } from "@/components/brand/LogoSplash";
import { AboutDialog } from "@/components/landing/AboutDialog";
import { Backdrop } from "@/components/landing/Backdrop";
import { Community } from "@/components/landing/Community";
import { Enter } from "@/components/landing/Enter";
import { HeadToHead } from "@/components/landing/HeadToHead";
import { HeroSolids } from "@/components/landing/HeroSolids";
import { LocaleSwitcher } from "@/components/landing/LocaleSwitcher";
import linkPreview from "@/components/landing/link-preview.png";
import { WrappedForm } from "@/components/landing/WrappedForm";
import { ASSET_TAGS } from "@/components/story/InlineAsset";
import { pickMessages } from "@/i18n/pick-messages";
import { routing } from "@/i18n/routing";
import { localizedAlternates, localizedPath } from "@/i18n/seo";
import { currentYear, FIRST_YEAR, vsYear } from "@/lib/year";

const GITHUB_PROFILE_SETTINGS = "https://github.com/settings/profile";

/** Years offered by the form, current first. Cached, so the landing stays prerendered. */
async function formYears(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  const years: number[] = [];
  for (let year = currentYear(); year >= FIRST_YEAR; year--) years.push(year);
  return years;
}

/** The year the landing talks about: title bar, form default, head to head (vsYear). Cached too. */
async function defaultYear(): Promise<number> {
  "use cache";
  cacheLife("hours");
  return vsYear();
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  const title = t("homeTitle");
  const description = t("siteDescription");
  // The logo and the name only, so one picture serves every locale (docs/design.md §12).
  const image = {
    url: linkPreview.src,
    width: linkPreview.width,
    height: linkPreview.height,
    alt: t("siteName"),
  };
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/"),
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: localizedPath(locale, "/"),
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

/** The link to GitHub's profile settings, in the private contributions tips. */
const settingsLink = (newTab: string) => (chunks: ReactNode) => (
  <a
    href={GITHUB_PROFILE_SETTINGS}
    className="text-white underline decoration-key/60 underline-offset-4 transition-colors hover:decoration-key"
    target="_blank"
    rel="noreferrer"
  >
    {chunks}
    <span className="sr-only"> {newTab}</span>
  </a>
);

/** One column grid shared by the bar, the hero and the footer, so their edges line up. */
const WRAP = "mx-auto w-full max-w-[100rem] px-6 lg:px-12 2xl:px-16";

// Landing: username and year, and how to include private contributions (US-01, US-02).
// One screen: centered pitch and form framed by the 3D solids, then a quiet footer.
export default async function HomePage() {
  const [t, years, recentYear, messages] = await Promise.all([
    getTranslations("Home"),
    formYears(),
    defaultYear(),
    getMessages(),
  ]);
  const clientMessages = pickMessages(messages, [
    "Home",
    "Story",
    "Errors",
  ]) as AbstractIntlMessages;
  const link = settingsLink(t("newTab"));
  const trust = ["trustPublic", "trustAccount", "trustCookie"] as const;
  return (
    <NextIntlClientProvider messages={clientMessages}>
      <Backdrop />
      <div className="landing flex min-h-dvh flex-col overflow-clip">
        <LogoSplash />
        <header
          className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-4 lg:py-5`}
        >
          <div className="flex items-center gap-3">
            <span data-logo-slot="" className="block w-10">
              <Logo className="block w-full" />
            </span>
            <p data-after-logo="" className="type-display text-base text-white">
              {t("eyebrow", { year: recentYear })}
            </p>
          </div>
          <div data-after-logo="">
            <Community />
          </div>
        </header>

        <main
          className={`${WRAP} relative flex flex-1 flex-col items-center justify-center py-4 lg:py-6`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-20 size-[min(75vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-2/30 blur-3xl"
          />
          <HeroSolids />

          <div className="relative z-10 flex w-full max-w-6xl flex-col items-center gap-5 text-center sm:gap-6 lg:gap-7">
            <Enter>
              <h1 className="type-display text-balance text-5xl text-white sm:text-6xl xl:text-[5.5rem] 2xl:text-[6.75rem] lg:leading-[1.02]">
                {t.rich("title", ASSET_TAGS)}
              </h1>
            </Enter>
            <Enter order={1}>
              <p className="type-text max-w-2xl text-pretty text-lg text-white/75 sm:text-[1.375rem] sm:leading-snug">
                {t("subtitle")}
              </p>
            </Enter>
            <Enter order={2} className="w-full max-w-3xl">
              <WrappedForm years={years} defaultYear={recentYear} />
            </Enter>
            <Enter order={3}>
              <ul className="type-text flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/70">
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
                {t.rich("privateTipShort", { link })}
              </p>
            </Enter>
          </div>
        </main>

        <div data-after-logo="" className={WRAP}>
          <HeadToHead year={recentYear} />
        </div>

        <footer data-after-logo="" className={WRAP}>
          <div className="flex items-center justify-between gap-4 py-2">
            <AboutDialog title={t("aboutTitle")} closeLabel={t("aboutClose")}>
              <p className="text-pretty">{t("about")}</p>
              <p className="text-pretty">
                {t.rich("privateContributionsTip", { link })}
              </p>
            </AboutDialog>
            <LocaleSwitcher />
          </div>
        </footer>
      </div>
    </NextIntlClientProvider>
  );
}
