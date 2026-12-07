import type { CSSProperties, ReactNode } from "react";

/**
 * Fades and rises once, `order` steps after the first (docs/design.md §6). Pure CSS
 * (globals.css, .enter): no client JavaScript, and the content is painted before hydration.
 */
export function Enter({
  order = 0,
  className = "",
  children,
}: {
  order?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`enter ${className}`}
      style={{ "--enter-order": order } as CSSProperties}
    >
      {children}
    </div>
  );
}
