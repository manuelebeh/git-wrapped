"use client";

import { Grain } from "@/components/story/Grain";

// The sky behind everything (docs/design.md §5), after the Copilot hero: a night-blue ground,
// a violet-blue glow falling from the top, and thin lines of light curving along the horizon.
// Pure CSS. `tinted` mixes the chapter's key into the glow; `paused` stops the drift
// (reduced motion stops it too, in globals.css). Decorative: hidden from screen readers.
export function CopilotSky({
  tinted = false,
  paused = false,
  calm = false,
  className = "",
}: {
  tinted?: boolean;
  paused?: boolean;
  /** A quieter sky, for slides with a chart of their own. */
  calm?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`copilot-sky pointer-events-none absolute inset-0 overflow-hidden bg-ground ${className}`}
      data-tinted={tinted || undefined}
      data-paused={paused || undefined}
      data-calm={calm || undefined}
    >
      <div className="sky-glow" />
      <div className="sky-core" />
      <div className="sky-horizon">
        <span className="sky-streak sky-streak-1" />
        <span className="sky-streak sky-streak-2" />
        <span className="sky-streak sky-streak-3" />
        <span className="sky-streak sky-streak-4" />
      </div>
      <div className="sky-dust" />
      <Grain />
      <div className="sky-vignette" />
    </div>
  );
}
