import { describe, expect, it } from "vitest";
import { routing } from "./routing";
import { localizedAlternates, localizedPath } from "./seo";

describe("localizedPath", () => {
  it("leaves the default locale unprefixed and prefixes the others", () => {
    expect(localizedPath("en", "/")).toBe("/");
    expect(localizedPath("fr", "/")).toBe("/fr");
    expect(localizedPath("en", "/octocat/2025")).toBe("/octocat/2025");
    expect(localizedPath("fr", "/octocat/2025")).toBe("/fr/octocat/2025");
  });
});

describe("localizedAlternates", () => {
  it("gives the same reciprocal set from every locale, with x-default", () => {
    const fromEn = localizedAlternates("en", "/octocat/2025");
    const fromFr = localizedAlternates("fr", "/octocat/2025");
    expect(fromEn.languages).toEqual({
      en: "/octocat/2025",
      fr: "/fr/octocat/2025",
      de: "/de/octocat/2025",
      es: "/es/octocat/2025",
      it: "/it/octocat/2025",
      "pt-BR": "/pt-BR/octocat/2025",
      "x-default": "/octocat/2025",
    });
    expect(fromFr.languages).toEqual(fromEn.languages);
  });

  it("makes each locale's canonical URL its own alternate", () => {
    for (const locale of routing.locales) {
      const { canonical, languages } = localizedAlternates(locale, "/");
      expect(languages).toHaveProperty(locale, canonical);
    }
  });
});
