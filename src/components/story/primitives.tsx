"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useFormatter } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { DURATION, EASE, RISE } from "@/lib/design/motion";
import { useStoryPlayback } from "./StoryContext";

// Building blocks of a slide (docs/design.md §3, §6). Every slide plays the same grammar:
// the hero rises, its siblings follow in reading order, then the body line fades in.

const seconds = (ms: number) => ms / 1000;

/** Fades and rises once, `order` steps after the hero (order 0). */
export function Reveal({
  order = 0,
  className,
  children,
}: {
  order?: number;
  className?: string;
  children: ReactNode;
}) {
  const { reduced } = useStoryPlayback();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: RISE }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? { duration: seconds(DURATION.reducedFade) }
          : {
              duration: seconds(DURATION.enter),
              ease: EASE.enter,
              delay: seconds(order * DURATION.stagger),
            }
      }
    >
      {children}
    </motion.div>
  );
}

/** The line that gives the number its meaning: opacity only, after the hero. */
export function Body({
  delay = DURATION.staggerBody,
  children,
}: {
  /** Milliseconds after the slide starts. */
  delay?: number;
  children: ReactNode;
}) {
  const { reduced } = useStoryPlayback();
  return (
    <motion.p
      className="type-text text-body mt-[6cqw] text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={
        reduced
          ? { duration: seconds(DURATION.reducedFade) }
          : { duration: seconds(750), ease: "linear", delay: seconds(delay) }
      }
    >
      {children}
    </motion.p>
  );
}

/** A sentence headline: wrap the data in <Data>, the rest is set light (design §3). */
export function Headline({ children }: { children: ReactNode }) {
  return (
    <h2 className="type-display-light text-headline text-center text-balance">
      {children}
    </h2>
  );
}

export function Data({ children }: { children: ReactNode }) {
  return <strong className="font-black">{children}</strong>;
}

/**
 * Counts from 0 to `value` (design §6): whole numbers, tabular figures, paused with the
 * story. Screen readers get the final number at once.
 */
export function CountUp({
  value,
  className = "type-hero",
}: {
  value: number;
  className?: string;
}) {
  const { playing, reduced } = useStoryPlayback();
  const format = useFormatter();
  const count = useMotionValue(reduced ? value : 0);
  const text = useTransform(count, (v) => format.number(Math.round(v)));
  const controls = useRef<ReturnType<typeof animate> | null>(null);

  useEffect(() => {
    if (reduced) {
      count.set(value);
      return;
    }
    controls.current = animate(count, value, {
      duration: seconds(DURATION.count),
      ease: EASE.count,
    });
    return () => controls.current?.stop();
  }, [count, value, reduced]);

  useEffect(() => {
    if (playing) controls.current?.play();
    else controls.current?.pause();
  }, [playing]);

  const final = format.number(value);
  return (
    <span className={className} style={{ fontSize: heroSize(final.length) }}>
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="sr-only">{final}</span>
    </span>
  );
}

/** Hero numeral size (design §3): half the frame width, smaller so the final number fits. */
export function heroSize(characters: number): string {
  // An Archivo figure at weight 900 and width 100% is about 0.64 em wide.
  const fit = 88 / (Math.max(characters, 1) * 0.64);
  return `${Math.min(50, Math.floor(fit))}cqw`;
}
