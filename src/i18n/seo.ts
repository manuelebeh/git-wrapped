import type { Metadata } from "next";
import { type Locale, routing } from "./routing";

/**
 * Public pathname of a page in a locale (`localePrefix: "as-needed"`): `/octocat/2025` in
 * English, `/fr/octocat/2025` in French, `/` and `/fr` for the landing. Plain string work, so
 * client components and tests can use it (next-intl's `getPathname` needs Next's runtime).
 */
export function localizedPath(locale: Locale, href: string): string {
  if (locale === routing.defaultLocale) return href;
  return href === "/" ? `/${locale}` : `/${locale}${href}`;
}

/**
 * `alternates` of a page: its own canonical URL, one alternate per locale (the set is
 * reciprocal and includes the page itself) and `x-default`, the default locale's URL.
 * Relative paths: they resolve against `metadataBase` (the root layout).
 */
export function localizedAlternates(
  locale: Locale,
  href: string,
): NonNullable<Metadata["alternates"]> {
  return {
    canonical: localizedPath(locale, href),
    languages: {
      ...Object.fromEntries(
        routing.locales.map((other) => [other, localizedPath(other, href)]),
      ),
      "x-default": localizedPath(routing.defaultLocale, href),
    },
  };
}
