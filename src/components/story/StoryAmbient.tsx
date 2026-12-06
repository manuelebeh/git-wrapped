"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Chapter } from "@/lib/design/chapters";
import { Grain } from "./Grain";
import { StoryArt } from "./StoryArt";
import { AMBIENT_ID } from "./StoryFrame";

// The light around the story on a desktop screen (docs/design.md §4): the chapter's own art,
// blown up behind the frame and cross-faded when the chapter changes, a halo in its key,
// arrows at the sides and the keys. Not shown on a phone. Provisional look, for JP to review.
export function StoryAmbient({
  chapter,
  reduced,
  index,
  total,
  onPrevious,
  onNext,
}: {
  chapter: Chapter;
  reduced: boolean;
  index: number;
  total: number;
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
            key={chapter}
            data-chapter={chapter}
            className="absolute inset-0 [container-type:inline-size]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.9 }}
          >
            <div className="absolute inset-0 opacity-80">
              <StoryArt kind="ripples" reduced={reduced} />
            </div>
            <Grain />
            <div className="absolute top-1/2 left-1/2 h-[80vh] w-[min(60vw,48vh)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-key/25 blur-[140px]" />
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
        <Arrow
          label={t("next")}
          disabled={index === total - 1}
          onClick={onNext}
        >
          <path d="m10 5 7 7-7 7" />
        </Arrow>
      </div>
      <p
        aria-hidden="true"
        className="type-text absolute inset-x-0 bottom-4 flex items-center justify-center gap-3 text-sm font-bold text-white"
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
      onClick={onClick}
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
      className={`grid h-8 place-items-center rounded-sm border-2 border-white/60 bg-black/50 ${wide ? "px-4" : "w-8"}`}
    >
      {children}
    </span>
  );
}
