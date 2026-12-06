import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import { siteUrl } from "@/lib/site";

// The landing, once per locale, each entry listing every language version. Wrapped pages are
// not listed: they opt out of search results (noindex) and there is one per user and year.
export default function sitemap(): MetadataRoute.Sitemap {
  const host = siteUrl();
  const languages = {
    ...Object.fromEntries(
      routing.locales.map((locale) => [
        locale,
        host + localizedPath(locale, "/"),
      ]),
    ),
    "x-default": host + localizedPath(routing.defaultLocale, "/"),
  };
  return routing.locales.map((locale) => ({
    url: host + localizedPath(locale, "/"),
    alternates: { languages },
  }));
}
