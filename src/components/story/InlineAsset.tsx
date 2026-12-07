import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CodeIcon,
  CodeReviewIcon,
  FlameIcon,
  GitCommitIcon,
  GitMergeIcon,
  GitPullRequestIcon,
  GlobeIcon,
  IssueOpenedIcon,
  PulseIcon,
  RepoIcon,
  RocketIcon,
  SparkleFillIcon,
  StarFillIcon,
  TrophyIcon,
  ZapIcon,
} from "@primer/octicons-react";
import type { ReactNode } from "react";

// Small glossy assets set inside a sentence, like GitHub Universe's titles
// (« Where {} the 🌐 world builds software »): a lacquered pill or orb carrying a GitHub
// Octicon, the height of a capital. Colour lives here, never in the text (docs/design.md §2).
// Plain markup and CSS (globals.css, .inline-asset), so it renders on the server too.
// Decorative: the words around it already say what it shows.

const ICONS = {
  calendar: CalendarIcon,
  check: CheckIcon,
  clock: ClockIcon,
  code: CodeIcon,
  review: CodeReviewIcon,
  flame: FlameIcon,
  commit: GitCommitIcon,
  merge: GitMergeIcon,
  pull: GitPullRequestIcon,
  globe: GlobeIcon,
  issue: IssueOpenedIcon,
  pulse: PulseIcon,
  repo: RepoIcon,
  rocket: RocketIcon,
  sparkle: SparkleFillIcon,
  star: StarFillIcon,
  trophy: TrophyIcon,
  zap: ZapIcon,
} as const;

export type AssetIcon = keyof typeof ICONS | "braces";

export const ASSET_TONES = [
  "violet",
  "blue",
  "magenta",
  "ember",
  "teal",
  "lime",
] as const;
export type AssetTone = (typeof ASSET_TONES)[number];

export function InlineAsset({
  icon,
  tone = "violet",
  shape = "pill",
  order = 0,
  className = "",
}: {
  icon: AssetIcon;
  tone?: AssetTone;
  /** A wide pill, or a round orb. */
  shape?: "pill" | "orb";
  /** Staggers the pop when several sit in one line. */
  order?: number;
  className?: string;
}) {
  const Icon = icon === "braces" ? null : ICONS[icon];
  return (
    <span
      aria-hidden="true"
      className={`inline-asset ${className}`}
      data-tone={tone}
      data-shape={shape}
      style={{ "--order": order } as React.CSSProperties}
    >
      {Icon ? (
        <Icon className="inline-asset-icon" />
      ) : (
        <span className="inline-asset-glyph">{"{ }"}</span>
      )}
    </span>
  );
}

/**
 * Rich-text tags for t.rich: each empty tag in a message (`<code></code>`) becomes an asset,
 * so every language places them where its sentence wants them.
 */
export const ASSET_TAGS = {
  code: () => <InlineAsset icon="braces" tone="violet" />,
  commit: () => <InlineAsset icon="commit" tone="violet" shape="orb" />,
  globe: () => <InlineAsset icon="globe" tone="blue" shape="orb" order={1} />,
  repo: () => <InlineAsset icon="repo" tone="magenta" />,
  pulse: () => <InlineAsset icon="pulse" tone="teal" shape="orb" />,
  star: () => <InlineAsset icon="star" tone="ember" shape="orb" />,
  flame: () => <InlineAsset icon="flame" tone="ember" />,
  calendar: () => <InlineAsset icon="calendar" tone="blue" />,
  clock: () => <InlineAsset icon="clock" tone="teal" shape="orb" />,
  trophy: () => <InlineAsset icon="trophy" tone="ember" shape="orb" />,
  rocket: () => <InlineAsset icon="rocket" tone="magenta" shape="orb" />,
} satisfies Record<string, (chunks: ReactNode) => ReactNode>;

/** The same tags for t.markup (accessible labels): the assets say nothing aloud. */
export const ASSET_MARKUP = Object.fromEntries(
  Object.keys(ASSET_TAGS).map((tag) => [tag, () => ""]),
) as Record<keyof typeof ASSET_TAGS, () => string>;

/** A label built with ASSET_MARKUP, without the spaces the assets left. */
export function plain(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .trim();
}
