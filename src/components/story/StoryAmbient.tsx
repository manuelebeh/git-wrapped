"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import type { SlideLook } from "@/components/three/story-scenes";
import { sound } from "@/lib/sound/engine";
import { AMBIENT_ID } from "./StoryFrame";

// The light around the story on a desktop screen (docs/design.md §4): the slide's own sky,
// blurred and dimmed behind the frame and cross-faded when it changes, arrows at the sides and
// the keys underneath. Not shown on a phone.
export function StoryAmbient({
  look,
  reduced,
  index,
  onPrevious,
  onNext,
}: {
  look: SlideLook;
  reduced: boolean;
  index: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const t = useTranslations("Story.controls");
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.getElementById(AMBIENT_ID)), []);

  // The light leans away from the pointer a little (a CSS variable, no re-render).
  useEffect(() => {
    if (reduced || !host) return;
    const onMove = (event: PointerEvent) => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      host.style.setProperty("--lean-x", `${(-x * 3).toFixed(2)}%`);
      host.style.setProperty("--lean-y", `${(-y * 3).toFixed(2)}%`);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [host, reduced]);

  if (!host) return null;
  return createPortal(
    <div className="story-ambient absolute inset-0">
      <div
        className="absolute inset-0 transition-transform duration-700 ease-out"
        style={{
          transform:
            "translate(var(--lean-x, 0), var(--lean-y, 0)) scale(1.08)",
        }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={`${look.sky}-${look.hue}`}
            className="absolute inset-0 [container-type:inline-size]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.9 }}
          >
            {/* The slide's own sky, blurred and dimmed, so the frame stands out. */}
            <div className="absolute inset-0 scale-110 opacity-60 blur-[48px] saturate-150">
              <CopilotSky
                sky={look.sky}
                hue={look.hue}
                paused={reduced}
                grain={false}
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--ground)_100%)]" />

      {/* The frame sits in the middle: arrows on each side, keys underneath. */}
      <div className="absolute inset-0 flex items-center justify-center gap-6">
        <Arrow
          label={t("previous")}
          disabled={index === 0}
          onClick={onPrevious}
        >
          <path d="m14 5-7 7 7 7" />
        </Arrow>
        <div style={{ width: "var(--story-w)" }} />
        <Arrow label={t("next")} disabled={false} onClick={onNext}>
          <path d="m10 5 7 7-7 7" />
        </Arrow>
      </div>
      <p
        aria-hidden="true"
        className="type-text absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center justify-center gap-3 rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/15 backdrop-blur-md"
      >
        <Key>←</Key>
        <Key>→</Key>
        <Key wide>␣</Key>
      </p>
    </div>,
    host,
  );
}

function Arrow({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        sound.play("step");
        onClick();
      }}
      className="pointer-events-auto grid size-16 cursor-pointer place-items-center rounded-full border-2 border-white/60 bg-black/50 text-white transition hover:border-white hover:bg-white hover:text-ground focus-visible:ring-4 focus-visible:ring-white/60 focus-visible:outline-none disabled:cursor-default disabled:opacity-25 disabled:hover:border-white/60 disabled:hover:bg-black/50 disabled:hover:text-white"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}

function Key({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <span
      className={`grid h-7 place-items-center rounded-md border border-white/30 bg-white/10 ${wide ? "px-4" : "w-8"}`}
    >
      {children}
    </span>
  );
}
