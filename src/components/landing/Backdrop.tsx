"use client";

import { CopilotSky } from "@/components/backdrop/CopilotSky";

// The landing's background (docs/design.md §5): the Copilot sky, fixed behind the page. Its height
// does not follow the address bar (lvh, not inset-0), for the reason given in Replay.tsx.
export function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden"
    >
      <CopilotSky />
    </div>
  );
}
