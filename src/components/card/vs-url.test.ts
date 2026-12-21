import { describe, expect, it } from "vitest";
import { VS_CARD_VERSION } from "./card-version";
import { readVsCardSearch, vsCardPath } from "./vs-url";

const v = VS_CARD_VERSION;
const read = (search: string) => readVsCardSearch(new URLSearchParams(search));

describe("vs card URL", () => {
  it("builds one URL per card, with the colour and the version", () => {
    expect(vsCardPath("fr", "a", "b", "story", "teal")).toBe(
      `/api/og/fr/vs/a/b/story?hue=teal&v=${v}`,
    );
    expect(vsCardPath("en", "a", "b", "wide")).toBe(
      `/api/og/en/vs/a/b/wide?hue=blue&v=${v}`,
    );
  });

  it("accepts its own query string as it is", () => {
    expect(read(`hue=ember&v=${v}`)).toEqual({ hue: "ember", canonical: null });
  });

  it("points anything else to the canonical query string", () => {
    expect(read(`hue=ember&v=${v}&x=1`).canonical).toBe(`hue=ember&v=${v}`);
    expect(read(`v=${v}&hue=ember`).canonical).toBe(`hue=ember&v=${v}`);
    expect(read("hue=ember").canonical).toBe(`hue=ember&v=${v}`);
    expect(read("")).toEqual({ hue: "blue", canonical: `hue=blue&v=${v}` });
    expect(read(`hue=<script>&v=${v}`)).toEqual({
      hue: "blue",
      canonical: `hue=blue&v=${v}`,
    });
  });
});
