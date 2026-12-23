import {
  LOGO_BOOKMARK,
  LOGO_DISC,
  LOGO_HEIGHT,
  LOGO_WIDTH,
} from "./logo-paths";

// The flat git-wrapped mark as the app shows it (docs/design.md §12): white, the disc letting
// the sky through and the bookmark solid. Decorative: the name of the site is always written
// next to it.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      className={className}
    >
      <path className="fill-white" fillOpacity={0.4} d={LOGO_DISC} />
      <path className="fill-white" fillOpacity={0.95} d={LOGO_BOOKMARK} />
    </svg>
  );
}
