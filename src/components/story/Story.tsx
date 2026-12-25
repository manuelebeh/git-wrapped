"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import { Grain } from "@/components/story/Grain";
import {
  SLIDE_FALLBACK as FALLBACK,
  STORY_HORIZON,
  slideLook,
} from "@/components/three/story-scenes";
import { Universe3D } from "@/components/three/Universe3D";
import { Link } from "@/i18n/navigation";
import type { Chapter } from "@/lib/design/chapters";
import { DURATION, EASE } from "@/lib/design/motion";
import { sound } from "@/lib/sound/engine";
import { PROGRESSIONS, slideIntensity, slideSection } from "@/lib/sound/theory";
import { useSoundEnabled } from "@/lib/sound/use-sound";
import { StoryAmbient } from "./StoryAmbient";
import { StoryContext } from "./StoryContext";
import { initialStoryState, isPlaying, storyReducer } from "./story-state";
import { UniverseField } from "./UniverseField";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

export interface StorySlide {
  id: string;
  chapter: Chapter;
  /** Reading time in ms (design §6): 3 to 7 s; a count slide lasts at least the count plus 2 s. */
  duration: number;
  /** How much sky behind the slide (design §5): a slide without art gets a calmer sky. */
  art?: ArtKind;
  /** One sentence read by screen readers when the slide shows. */
  label: string;
  content: ReactNode;
}

/** Kept from the canvas fields: any art means the full sky (design §5). */
export type ArtKind = "ripples" | "rings" | "blobs" | "cells";

/** A press longer than this is a hold (pause), not a tap. */
const HOLD_MS = 250;

// A fieldset too: a tap between two of its buttons must not move the story. Likewise
// [data-interactive], on what is swiped or scrolled inside a slide.
const INTERACTIVE =
  "a, button, input, select, textarea, fieldset, [role='button'], [data-interactive]";

// Story engine (US-03, docs/design.md §4 and §6): slides, progress bar, tap / keyboard
// navigation, hold or Space to pause, vertical push between slides.
export function Story({
  slides,
  login,
  avatarUrl,
  title,
  onFinished,
}: {
  slides: StorySlide[];
  login: string;
  avatarUrl: string;
  /** Accessible name of the story, e.g. "octocat's 2025 Wrapped". */
  title: string;
  /** Called once the last slide has played out, or the visitor steps past it. */
  onFinished?: () => void;
}) {
  const t = useTranslations("Story.controls");
  const reduced = usePrefersReducedMotion();
  const [state, dispatch] = useReducer(
    storyReducer,
    slides.length,
    initialStoryState,
  );
  const playing = isPlaying(state);
  const pause = useCallback(() => dispatch({ type: "pause" }), []);
  const [detail, setDetail] = useState<{
    slideId: string;
    text: string;
  } | null>(null);
  const announce = useCallback((slideId: string, text: string) => {
    setDetail((current) =>
      current && current.slideId === slideId && current.text === text
        ? current
        : { slideId, text },
    );
  }, []);
  useEffect(() => {
    if (state.finished) onFinished?.();
  }, [state.finished, onFinished]);
  const slide = slides[state.index];
  const look = slideLook(slide.id);
  const scene = look.scene;
  const opensChapter =
    state.index > 0 && slides[state.index - 1].chapter !== slide.chapter;

  // Direction of the last move, for the push: 1 forward, -1 back.
  const previous = useRef(state.index);
  const direction = state.index >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = state.index;
  }, [state.index]);

  // Sound (design §8): the score follows the slides, and a new chapter rings in.
  useEffect(() => {
    sound.music.start();
    return () => sound.music.stop(3);
  }, []);
  const section = slideSection(slide.id, slide.chapter);
  const intensity = slideIntensity(slide.id, slide.chapter);
  useEffect(() => {
    sound.music.set(section, intensity);
  }, [section, intensity]);
  const ringsIn = opensChapter && direction === 1;
  useEffect(() => {
    if (ringsIn) sound.play("chapter", { chord: PROGRESSIONS[section][0] });
  }, [ringsIn, section]);
  // Paused or held: the music goes under water instead of stopping.
  useEffect(() => {
    sound.music.muffle(!playing && !state.finished);
  }, [playing, state.finished]);
  const soundOn = useSoundEnabled();

  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  // Keyboard: ← → move, Space pauses. Buttons keep their own Space and Enter.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "m" || event.key === "M") {
        sound.setEnabled(!sound.enabled());
        return;
      }
      // Inside a part that is swiped, the arrows scroll it.
      const swiped = (event.target as Element | null)?.closest?.(
        "[data-interactive]",
      );
      if (swiped && event.key.startsWith("Arrow")) return;
      if (event.key === "ArrowRight") dispatch({ type: "next" });
      else if (event.key === "ArrowLeft") dispatch({ type: "previous" });
      else if (event.key === " ") {
        if ((event.target as Element | null)?.closest?.(INTERACTIVE)) return;
        event.preventDefault();
        dispatch({ type: "toggle-pause" });
      } else return;
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onVisibility = () =>
      dispatch({ type: "visibility", hidden: document.hidden });
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Tap the left half to go back, the right half to go forward; hold to pause.
  const pressedAt = useRef(0);
  const onInteractive = (target: EventTarget) =>
    (target as Element).closest?.(INTERACTIVE) !== null;

  function onPointerDown(event: PointerEvent) {
    if (onInteractive(event.target)) return;
    pressedAt.current = event.timeStamp;
    dispatch({ type: "hold", holding: true });
  }
  function onPointerEnd() {
    dispatch({ type: "hold", holding: false });
  }
  function onClick(event: MouseEvent<HTMLElement>) {
    if (onInteractive(event.target)) return;
    const held = event.timeStamp - pressedAt.current > HOLD_MS;
    pressedAt.current = 0;
    if (held) return;
    const box = event.currentTarget.getBoundingClientRect();
    const left = event.clientX - box.left < box.width / 2;
    dispatch({ type: left ? "previous" : "next" });
  }

  const position = t("position", {
    current: state.index + 1,
    total: slides.length,
  });

  return (
    <StoryContext.Provider value={{ playing, reduced, pause, announce }}>
      <MotionConfig reducedMotion="user">
        <StoryAmbient
          look={look}
          reduced={reduced}
          index={state.index}
          onPrevious={() => dispatch({ type: "previous" })}
          onNext={() => dispatch({ type: "next" })}
        />
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: arrow keys and the buttons below do the same */}
        <section
          ref={root}
          tabIndex={-1}
          aria-roledescription={t("story")}
          aria-label={title}
          data-chapter={slide.chapter}
          className="relative h-full touch-manipulation select-none outline-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          onClick={onClick}
        >
          <h1 className="sr-only">{title}</h1>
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
                grain={false}
                horizon={STORY_HORIZON}
              />
            </motion.div>
          </AnimatePresence>
          {/* One grain over the skies, not one per sky: while two skies cross-fade, their
              grains doubled, and inside a fading layer the overlay blend has nothing to mix
              with (iOS Safari): the noise showed raw, as a grey haze over the slide. */}
          <Grain />

          {scene ? (
            <Universe3D
              scene={scene}
              paused={!playing}
              reduced={reduced}
              className="absolute inset-0 z-[1] [mask-image:linear-gradient(to_bottom,transparent_0_8%,#000_16%_88%,transparent_97%)]"
              fallback={
                <UniverseField key={slide.id} variant={FALLBACK[scene]} />
              }
            />
          ) : null}

          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={slide.id}
              custom={direction}
              role="group"
              aria-roledescription={t("slide")}
              aria-label={position}
              data-chapter={slide.chapter}
              className="absolute inset-0 z-[2] flex flex-col items-center justify-center px-[6cqw] text-white"
              variants={{
                enter: (dir: number) => ({ y: reduced ? 0 : `${dir * 100}%` }),
                center: { y: 0 },
                exit: (dir: number) => ({
                  y: reduced ? 0 : `${dir * -100}%`,
                  opacity: reduced ? 0 : 1,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                duration: reduced ? 0 : DURATION.push / 1000,
                ease: EASE.push,
              }}
            >
              {slide.content}
            </motion.div>
          </AnimatePresence>

          <header className="absolute inset-x-0 top-0 z-10 flex flex-col gap-[3cqw] px-[4cqw] pt-[3cqw] text-white">
            <ol className="flex gap-[1cqw]" aria-hidden="true">
              {slides.map((s, i) => (
                <li
                  key={s.id}
                  className="h-[0.8cqw] min-h-[2px] flex-1 overflow-hidden rounded-full bg-white/30"
                >
                  {i < state.index || (i === state.index && reduced) ? (
                    <span className="block h-full w-full bg-white" />
                  ) : i === state.index ? (
                    <span
                      className="block h-full w-full origin-left bg-white"
                      style={{
                        animation: `story-fill ${s.duration}ms linear forwards`,
                        animationPlayState: playing ? "running" : "paused",
                      }}
                      onAnimationEnd={() => dispatch({ type: "ended" })}
                    />
                  ) : null}
                </li>
              ))}
            </ol>

            <div className="flex items-center gap-[2.5cqw]">
              <Image
                src={avatarUrl}
                alt=""
                width={64}
                height={64}
                className="size-[8cqw] rounded-full"
              />
              <span className="type-text text-caption grow truncate font-bold">
                {login}
              </span>
              <ControlButton
                label={soundOn ? t("soundOff") : t("soundOn")}
                onClick={() => sound.setEnabled(!soundOn)}
              >
                {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
              </ControlButton>
              <button
                type="button"
                className="story-sr-nav sr-only focus:not-sr-only"
                onClick={() => dispatch({ type: "previous" })}
                disabled={state.index === 0}
              >
                {t("previous")}
              </button>
              <button
                type="button"
                className="story-sr-nav sr-only focus:not-sr-only"
                onClick={() => dispatch({ type: "next" })}
              >
                {t("next")}
              </button>
              {reduced ? null : (
                <ControlButton
                  label={state.paused ? t("play") : t("pause")}
                  onClick={() => dispatch({ type: "toggle-pause" })}
                >
                  {state.paused ? <PlayIcon /> : <PauseIcon />}
                </ControlButton>
              )}
              <Link
                href="/"
                aria-label={t("close")}
                className="grid size-[9cqw] place-items-center rounded-full"
              >
                <CloseIcon />
              </Link>
            </div>
          </header>

          <p className="sr-only" aria-live="polite">
            {detail && detail.slideId === slide.id
              ? `${position}. ${slide.label} ${detail.text}`
              : `${position}. ${slide.label}`}
          </p>
        </section>
      </MotionConfig>
    </StoryContext.Provider>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-[9cqw] place-items-center rounded-full"
    >
      {children}
    </button>
  );
}

const icon = {
  width: "45%",
  height: "45%",
  viewBox: "0 0 24 24",
} as const;

function PauseIcon() {
  return (
    <svg {...icon} aria-hidden="true" fill="currentColor">
      <rect x="5" y="3" width="5" height="18" rx="1.5" />
      <rect x="14" y="3" width="5" height="18" rx="1.5" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg {...icon} aria-hidden="true" fill="currentColor">
      <path d="M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5Z" />
    </svg>
  );
}

function SoundOnIcon() {
  return (
    <svg
      {...icon}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

function SoundOffIcon() {
  return (
    <svg
      {...icon}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" fill="currentColor" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      {...icon}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}
