import { describe, expect, it } from "vitest";
import { parseAchievements } from "./achievements";

const html = `
<a href="/torvalds?achievement=pull-shark&amp;tab=achievements" class="position-relative"><img alt="Achievement: Pull Shark" class="achievement-badge-sidebar" /><span class="Label achievement-tier-label achievement-tier-label--bronze">x2</span></a>
<a href="/torvalds?achievement=pull-shark&amp;tab=achievements"><img alt="Achievement: Pull Shark" /><span class="achievement-tier-label--bronze">x2</span></a>
<a href="/torvalds?achievement=arctic-code-vault-contributor&amp;tab=achievements"><img alt="Achievement: Arctic Code Vault Contributor" /></a>
`;

describe("parseAchievements", () => {
  it("keeps one of each achievement, with tier and repeats", () => {
    expect(parseAchievements(html)).toEqual([
      { slug: "pull-shark", name: "Pull Shark", tier: "bronze", times: "x2" },
      {
        slug: "arctic-code-vault-contributor",
        name: "Arctic Code Vault Contributor",
        tier: null,
        times: null,
      },
    ]);
  });

  it("returns nothing when the profile has no achievements", () => {
    expect(parseAchievements("<html></html>")).toEqual([]);
  });
});
