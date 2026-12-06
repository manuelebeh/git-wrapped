import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Backdrop } from "@/components/landing/Backdrop";
import { Community } from "@/components/landing/Community";
import { Enter } from "@/components/landing/Enter";
import { WrappedForm } from "@/components/landing/WrappedForm";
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

// Landing: username and year, and how to include private contributions (US-01, US-02).
// Provisional premium look, built on the existing tokens only; the final look is JP's (#62).
export default async function HomePage() {
  const t = await getTranslations("Home");
  const years = await formYears();
  const trust = ["trustPublic", "trustAccount", "trustCookie"] as const;
  return (
    <>
      <Backdrop />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-10 px-6 py-16 sm:py-24">
        <header className="flex flex-col items-center gap-6 text-center">
          <Enter>
            <p className="type-display-light text-lg text-white/70">
              {t("eyebrow", { year: years[0] })}
            </p>
          </Enter>
          <Enter order={1}>
            <h1 className="type-display text-balance text-5xl text-key sm:text-6xl">
              {t("title")}
            </h1>
          </Enter>
          <Enter order={2}>
            <p className="type-text mx-auto max-w-sm text-balance text-lg text-white/75">
              {t("subtitle")}
            </p>
          </Enter>
        </header>
        <Enter order={3} className="sm:-mx-20">
          <WrappedForm years={years} />
        </Enter>
        <Enter order={4} className="flex flex-col gap-10">
          <p className="type-text text-center text-sm text-white/70">
            {trust.map((key) => t(key)).join(" · ")}
          </p>
          <Community />
          <p className="type-text text-balance text-center text-sm text-white/70">
            {t.rich("privateContributionsTip", {
              link: (chunks) => (
                <a
                  href={GITHUB_PROFILE_SETTINGS}
                  className="text-key underline underline-offset-4 hover:opacity-80"
                  target="_blank"
                  rel="noreferrer"
                >
                  {chunks}
                </a>
              ),
            })}
          </p>
          <footer className="type-text flex flex-col gap-1 border-t border-white/10 pt-10 text-center text-sm text-white/60">
            <h2 className="font-bold text-white/80">{t("aboutTitle")}</h2>
            <p className="text-pretty">{t("about")}</p>
          </footer>
        </Enter>
      </main>
    </>
  );
}
