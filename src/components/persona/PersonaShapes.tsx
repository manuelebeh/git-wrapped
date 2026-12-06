"use client";

import { motion } from "motion/react";
import { EASE } from "@/lib/design/motion";
import type { PersonaId } from "@/lib/stats/types";
import { useStoryPlayback } from "../story/StoryContext";
import { type PopProps, SHAPES } from "./persona-shapes";

// The persona's pop shapes on the slide (US-12), in its key (currentColor). Each shape pops
// in once, without overshoot (design §6), then idles in a slow loop. Still with reduced
// motion. Decorative: hidden from screen readers.

function MotionPop({
  order = 0,
  idle,
  cycle = 4,
  origin = [0.5, 0.5],
  children,
}: PopProps) {
  const { reduced } = useStoryPlayback();
  return (
    <motion.g
      style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
      initial={reduced ? false : { scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{
        delay: 0.25 + order * 0.12,
        duration: 0.55,
        ease: EASE.enter,
      }}
    >
      <motion.g
        style={{
          transformBox: "fill-box",
          originX: origin[0],
          originY: origin[1],
        }}
        animate={reduced || !idle ? undefined : idle}
        transition={{
          duration: cycle,
          repeat: Number.POSITIVE_INFINITY,
          repeatType: "mirror",
          ease: "easeInOut",
          delay: 0.9 + order * 0.12,
        }}
      >
        {children}
      </motion.g>
    </motion.g>
  );
}

const kit = { Pop: MotionPop, ink: "currentColor", ground: "var(--ground)" };

export function PersonaShapes({
  id,
  className,
}: {
  id: PersonaId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={className}
      overflow="visible"
    >
      {SHAPES[id](kit)}
    </svg>
  );
}
