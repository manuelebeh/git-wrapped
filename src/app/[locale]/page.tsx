import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { WrappedForm } from "@/components/landing/WrappedForm";
import { routing } from "@/i18n/routing";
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
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        routing.locales.map((other) => [other, `/${other}`]),
      ),
    },
    // The preview image comes with the landing design (#53).
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: `/${locale}`,
    },
    twitter: { card: "summary", title, description },
  };
}

// Landing: username and year, and how to include private contributions (US-01, US-02).
export default async function HomePage() {
  const t = await getTranslations("Home");
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="type-display text-5xl text-key">{t("title")}</h1>
        <p className="type-text text-lg">{t("subtitle")}</p>
      </header>
      <WrappedForm years={await formYears()} />
      <p className="type-text text-sm text-white/80">
        {t.rich("privateContributionsTip", {
          link: (chunks) => (
            <a
              href={GITHUB_PROFILE_SETTINGS}
              className="text-key underline underline-offset-4"
              rel="noreferrer"
            >
              {chunks}
            </a>
          ),
        })}
      </p>
      <footer className="type-text flex flex-col gap-1 border-t border-white/20 pt-6 text-sm text-white/70">
        <h2 className="font-bold text-white">{t("aboutTitle")}</h2>
        <p>{t("about")}</p>
      </footer>
    </main>
  );
}
