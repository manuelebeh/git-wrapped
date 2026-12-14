"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";
import { heroSize } from "@/lib/design/fit";
import { DURATION, EASE, RISE } from "@/lib/design/motion";
import type { CueOptions } from "@/lib/sound/cues";
import { sound } from "@/lib/sound/engine";
import type { Cue } from "@/lib/sound/packs";
import { tickCount, tickReached } from "@/lib/sound/theory";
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
      className="type-text text-body mt-[6cqw] text-center text-white/50"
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
    <h2 className="type-display-light text-headline text-center text-balance text-white/50">
      {children}
    </h2>
  );
}

export function Data({ children }: { children: ReactNode }) {
  return <strong className="font-black text-white">{children}</strong>;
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
    // The count ticks up the scale, then lands with a chord (design §8).
    let ticks = 0;
    const total = tickCount(value);
    controls.current = animate(count, value, {
      duration: seconds(DURATION.count),
      ease: EASE.count,
      onUpdate: (shown) => {
        const reached = tickReached(shown, value);
        if (reached <= ticks) return;
        ticks = reached;
        if (reached < total) sound.play("tick", { progress: reached / total });
      },
      onComplete: () => {
        if (value > 0) sound.play("land");
      },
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

/**
 * Plays a cue when it mounts, if the story is playing: for cues tied to an element's
 * entrance (a trophy appearing). Renders nothing.
 */
export function SoundCue({ cue, ...options }: { cue: Cue } & CueOptions) {
  const { playing, reduced } = useStoryPlayback();
  const fire = useRef(playing && !reduced);
  const { delay, index, progress } = options;
  useEffect(() => {
    if (fire.current) sound.play(cue, { delay, index, progress });
  }, [cue, delay, index, progress]);
  return null;
}

/** Shown where a slide waits for the commit sample (WithCommitSample). */
export function Waiting() {
  const t = useTranslations("Story");
  return (
    <p className="type-text text-body mt-[6cqw] animate-pulse text-center">
      {t("waiting")}
    </p>
  );
}

/** A ranked row (design §3: left-aligned inside lists): rank, name, then a value. */
export function RankRow({
  rank,
  name,
  value,
  detail,
}: {
  rank: number;
  name: string;
  value: string;
  /** Under the name: a bar or a second line. */
  detail?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[7cqw_1fr_auto] items-baseline gap-x-[3cqw] border-white/10 border-b py-[2.6cqw] last:border-0">
      <span className="type-display text-body text-white/40 tabular-nums">
        {rank}
      </span>
      <span className="min-w-0">
        <span className="type-display block truncate text-[5.2cqw]">
          {name}
        </span>
        {detail}
      </span>
      <span className="type-text text-body font-bold text-white/60 tabular-nums">
        {value}
      </span>
    </li>
  );
}
