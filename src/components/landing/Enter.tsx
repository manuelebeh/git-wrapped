"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { DURATION, EASE, RISE } from "@/lib/design/motion";

/** Fades and rises once, `order` steps after the first (docs/design.md §6). */
export function Enter({
  order = 0,
  className,
  children,
}: {
  order?: number;
  className?: string;
  children: ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: RISE }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? { duration: DURATION.reducedFade / 1000 }
          : {
              duration: DURATION.enter / 1000,
              ease: EASE.enter,
              delay: (order * DURATION.stagger) / 1000,
            }
      }
    >
      {children}
    </motion.div>
  );
}
