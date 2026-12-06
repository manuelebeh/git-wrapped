import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "fr", "de", "es", "it", "pt-BR"],
  defaultLocale: "en",
  // English has no prefix (`/octocat/2025`), the others do (`/fr/octocat/2025`). `/en/…` redirects
  // to the unprefixed URL, so each page has one canonical URL per language (ADR-0013).
  localePrefix: "as-needed",
  // No cookie (NFR-02) and no Accept-Language redirect: the locale comes from the URL alone, so
  // `/` is always English, the `x-default` of the hreflang set, and a shared link never changes.
  localeCookie: false,
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
