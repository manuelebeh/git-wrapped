import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "en",
  // No cookie (NFR-02): the locale comes from the URL, and "/" picks it from the browser's
  // languages each time instead of remembering the last one.
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
