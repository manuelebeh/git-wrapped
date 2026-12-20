"use client";

import { Grain } from "@/components/story/Grain";

// The skies behind the story and the pages (docs/design.md §5), after GitHub's own: the
// Copilot hero (aurora streaks on the horizon, a glow from the top), Copilot's purple arcs,
// the dashboard's planet horizon, and soft colour nebulae. Pure CSS (globals.css, .copilot-sky).
// `hue` picks the colours; `paused` stops the drift (reduced motion stops it too).
// Decorative: hidden from screen readers.

export const SKY_VARIANTS = [
  "aurora",
  "arcs",
  "planet",
  "nebula",
  "spotlight",
] as const;
export type SkyVariant = (typeof SKY_VARIANTS)[number];

export const SKY_HUES = ["violet", "blue", "magenta", "teal", "ember"] as const;
export type SkyHue = (typeof SKY_HUES)[number];

export interface SkyLook {
  sky: SkyVariant;
  hue: SkyHue;
}

export function CopilotSky({
  sky = "aurora",
  hue = "violet",
  paused = false,
  grain = true,
  horizon,
  className = "",
}: {
  sky?: SkyVariant;
  hue?: SkyHue;
  paused?: boolean;
  grain?: boolean;
  /** Planet sky: where the horizon starts, in % of the height (default 60). The story sets it
   *  lower so the line stays under the text. */
  horizon?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`copilot-sky pointer-events-none absolute inset-0 overflow-hidden bg-ground ${className}`}
      data-sky={sky}
      data-hue={hue}
      data-paused={paused || undefined}
      style={
        horizon === undefined
          ? undefined
          : ({ "--planet-top": `${horizon}%` } as React.CSSProperties)
      }
    >
      <div className="sky-glow" />
      <div className="sky-core" />
      {sky === "aurora" ? (
        <div className="sky-horizon">
          <span className="sky-streak sky-streak-1" />
          <span className="sky-streak sky-streak-2" />
          <span className="sky-streak sky-streak-3" />
          <span className="sky-streak sky-streak-4" />
        </div>
      ) : null}
      {sky === "arcs" ? (
        <div className="sky-arcs">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
      ) : null}
      {sky === "planet" ? (
        <>
          <div className="sky-planet-halo" />
          <div className="sky-planet" />
        </>
      ) : null}
      {sky === "nebula" ? (
        <div className="sky-nebula">
          <span className="sky-blob sky-blob-1" />
          <span className="sky-blob sky-blob-2" />
          <span className="sky-blob sky-blob-3" />
        </div>
      ) : null}
      <div className="sky-dust" />
      {grain ? <Grain /> : null}
      <div className="sky-vignette" />
    </div>
  );
}
