"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import type { StorySlide } from "@/components/story/Story";
import { StoryContext } from "@/components/story/StoryContext";
import { UniverseField } from "@/components/story/UniverseField";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import {
  SLIDE_FALLBACK,
  STORY_HORIZON,
  slideLook,
} from "@/components/three/story-scenes";
import { Universe3D } from "@/components/three/Universe3D";
import { DURATION, EASE } from "@/lib/design/motion";

// The landing's hero picture: a few real slides of the story, on a fictional year, playing in
// a loop in the 9:16 frame (docs/design.md §4, §6). It stops off screen, in a hidden tab, on
// the pause button, and never moves with prefers-reduced-motion. Provisional look for JP (#62).
export function StoryPreview({
  slides,
  label,
  pauseLabel,
  playLabel,
}: {
  slides: Omit<StorySlide, "label">[];
  /** Accessible name of the preview. */
  label: string;
  pauseLabel: string;
  playLabel: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [hidden, setHidden] = useState(false);
  const playing = !reduced && !paused && onScreen && !hidden;
  const slide = slides[index];
  const look = slideLook(slide.id);
  const scene = look.scene;

  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    observer.observe(element);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <StoryContext.Provider value={{ playing, reduced }}>
      <MotionConfig reducedMotion="user">
        <section
          ref={root}
          aria-label={label}
          data-chapter={slide.chapter}
          className="relative aspect-9/16 w-full select-none overflow-hidden rounded-2xl bg-ground shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] ring-1 ring-white/10 [container-type:inline-size]"
        >
          <div aria-hidden="true" className="absolute inset-0">
            <AnimatePresence initial={false}>
              <motion.div
                key={`${look.sky}-${look.hue}`}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.7 }}
              >
                <CopilotSky
                  sky={look.sky}
                  hue={look.hue}
                  paused={!playing}
                  horizon={STORY_HORIZON}
                />
              </motion.div>
            </AnimatePresence>
            {scene ? (
              <Universe3D
                scene={scene}
                paused={!playing}
                reduced={reduced}
                className="absolute inset-0"
                fallback={
                  <UniverseField
                    key={slide.id}
                    variant={SLIDE_FALLBACK[scene]}
                  />
                }
              />
            ) : null}

            <AnimatePresence initial={false}>
              <motion.div
                key={slide.id}
                data-chapter={slide.chapter}
                className="absolute inset-0 flex flex-col items-center justify-center px-[6cqw] text-white"
                initial={{ y: reduced ? 0 : "100%" }}
                animate={{ y: 0 }}
                exit={{ y: reduced ? 0 : "-100%" }}
                transition={{
                  duration: reduced ? 0 : DURATION.push / 1000,
                  ease: EASE.push,
                }}
              >
                {slide.content}
              </motion.div>
            </AnimatePresence>

            <ol className="absolute inset-x-0 top-0 flex gap-[1cqw] px-[4cqw] pt-[4cqw]">
              {slides.map((s, i) => (
                <li
                  key={s.id}
                  className="h-[0.8cqw] min-h-[2px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  {i < index || (i === index && reduced) ? (
                    <span className="block h-full w-full bg-white" />
                  ) : i === index ? (
                    <span
                      className="block h-full w-full origin-left bg-white"
                      style={{
                        animation: `story-fill ${s.duration}ms linear forwards`,
                        animationPlayState: playing ? "running" : "paused",
                      }}
                      onAnimationEnd={() =>
                        setIndex((current) => (current + 1) % slides.length)
                      }
                    />
                  ) : null}
                </li>
              ))}
            </ol>
          </div>

          {reduced ? null : (
            <button
              type="button"
              aria-label={paused ? playLabel : pauseLabel}
              aria-pressed={paused}
              onClick={() => setPaused((value) => !value)}
              className="absolute right-3 bottom-3 grid size-11 cursor-pointer place-items-center rounded-full bg-ground/60 text-white/80 ring-1 ring-white/15 backdrop-blur transition hover:-translate-y-px hover:text-white hover:ring-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:translate-y-0 active:scale-95"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="currentColor"
              >
                {paused ? (
                  <path d="M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5Z" />
                ) : (
                  <>
                    <rect x="5" y="3" width="5" height="18" rx="1.5" />
                    <rect x="14" y="3" width="5" height="18" rx="1.5" />
                  </>
                )}
              </svg>
            </button>
          )}
        </section>
      </MotionConfig>
    </StoryContext.Provider>
  );
}
