"use client";

import { CopilotSky } from "@/components/backdrop/CopilotSky";

// The landing's background (docs/design.md §5): the Copilot sky, fixed behind the page.
export function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <CopilotSky />
    </div>
  );
}
