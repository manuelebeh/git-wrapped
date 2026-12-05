// Conventional Commits, checked by the lefthook commit-msg hook and in CI.
// The scope is optional; when present it must be one of the areas below.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [
      2,
      "always",
      [
        "build",
        "chore",
        "ci",
        "docs",
        "feat",
        "fix",
        "perf",
        "refactor",
        "revert",
        "style",
        "test",
      ],
    ],
    "scope-enum": [
      2,
      "always",
      [
        "story",
        "ui",
        "data",
        "stats",
        "auth",
        "share",
        "i18n",
        "docs",
        "ci",
        "deps",
        "config",
      ],
    ],
    // Bodies may quote long URLs or release notes (Dependabot).
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};
