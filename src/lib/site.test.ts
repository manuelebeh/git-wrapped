import { describe, expect, it } from "vitest";
import { siteUrl } from "./site";

describe("siteUrl", () => {
  it("prefers SITE_URL, without a trailing slash", () => {
    expect(
      siteUrl({
        SITE_URL: "https://wrapped.example/",
        VERCEL_URL: "x.vercel.app",
      }),
    ).toBe("https://wrapped.example");
  });

  it("uses the production address in production, the preview's own otherwise", () => {
    const vercel = {
      VERCEL_PROJECT_PRODUCTION_URL: "app.vercel.app",
      VERCEL_URL: "app-git-branch.vercel.app",
    };
    expect(siteUrl({ ...vercel, VERCEL_ENV: "production" })).toBe(
      "https://app.vercel.app",
    );
    expect(siteUrl({ ...vercel, VERCEL_ENV: "preview" })).toBe(
      "https://app-git-branch.vercel.app",
    );
  });

  it("falls back to the local dev server", () => {
    expect(siteUrl({})).toBe("http://localhost:3000");
    expect(siteUrl({ PORT: "3109" })).toBe("http://localhost:3109");
  });
});
