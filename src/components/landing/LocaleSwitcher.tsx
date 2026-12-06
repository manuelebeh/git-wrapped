import { getLocale, getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { type Locale, routing } from "@/i18n/routing";
import { LocaleMenu } from "./LocaleMenu";

/** Each language named in itself, so a visitor finds theirs whatever the page's language. */
const NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
  it: "Italiano",
  "pt-BR": "Português (Brasil)",
};

// The landing's language switcher (ADR-0013): plain links to the same page in each locale,
// no cookie and no detection, so the URL alone keeps the choice. English links to `/`, not
// to `/en` and its redirect.
export async function LocaleSwitcher() {
  const [current, t] = await Promise.all([
    getLocale(),
    getTranslations("Home"),
  ]);
  return (
    <LocaleMenu
      label={t("languageLabel", { name: NAMES[current as Locale] })}
      current={current}
      options={routing.locales.map((locale) => ({
        locale,
        name: NAMES[locale],
        href: getPathname({ href: "/", locale }),
      }))}
    />
  );
}
