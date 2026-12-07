"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { INTRO, introSpeed } from "@/lib/design/warp";
import { Universe3D } from "../three/Universe3D";
import type { Target } from "./IntroProvider";
import { WarpCanvas } from "./WarpCanvas";

// The opening sequence's overlay (docs/design.md §9), loaded on demand by IntroProvider.

/** Literal class names, so Tailwind finds them. */
const RIBBONS = [
  "bg-ramp-2",
  "bg-ramp-3",
  "bg-ramp-4",
  "bg-ramp-5",
  "bg-ramp-6",
] as const;
const jump = INTRO.jump / 1000;
const ENTER = [0.25, 0.9, 0.35, 1] as const;

export default function IntroOverlay({
  target,
  revealing,
  onSkip,
}: {
  target: Target;
  revealing: boolean;
  onSkip: () => void;
}) {
  const t = useTranslations("Story");
  // The solids burst around the name once the stars have jumped.
  const [ring, setRing] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setRing(true), INTRO.jump);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <motion.div
      data-chapter="rhythm"
      className="fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-ground"
      style={{ pointerEvents: revealing ? "none" : "auto" }}
      animate={
        revealing ? { opacity: 0, scale: 1.12 } : { opacity: 1, scale: 1 }
      }
      transition={{ duration: INTRO.reveal / 1000, ease: [0.4, 0, 0.2, 1] }}
      onClick={onSkip}
    >
      <p role="status" className="sr-only">
        {t("title", { username: target.login, year: target.year })}
      </p>
      <div aria-hidden="true" className="absolute inset-0">
        <WarpCanvas speed={introSpeed} reduced={false} />

        {/* Before the jump: the login, a quiet label that the stars overtake. */}
        <motion.p
          className="type-display-light absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-xl tracking-[0.3em] text-white sm:text-3xl"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.9, 1, 1.15, 1.3] }}
          transition={{
            duration: jump,
            times: [0, 0.2, 0.8, 1],
            ease: "linear",
          }}
        >
          {target.login}
        </motion.p>

        {/* The jump: a flash, and ribbons of the ramp sweeping across. */}
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,white_0%,var(--key)_30%,transparent_70%)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.95, 0] }}
          transition={{ delay: jump, duration: 0.7, ease: "easeOut" }}
        />
        {RIBBONS.map((ribbon, i) => (
          <motion.div
            key={ribbon}
            className={`absolute inset-x-0 top-1/2 h-[0.9vh] ${ribbon} shadow-[0_0_40px_var(--key)]`}
            style={{ marginTop: `${(i - 2) * 2.2}vh` }}
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: [1, 0], scaleX: [0, 1.2] }}
            transition={{
              delay: jump + i * 0.04,
              duration: 0.9,
              ease: [0.2, 0.6, 0.35, 1],
            }}
          />
        ))}

        {/* The title card: solids burst out around the name (the Universe banner), behind a
            soft shape of light that sharpens into the name. */}
        {ring ? (
          <Universe3D scene="intro" className="absolute inset-0" />
        ) : null}
        <motion.div
          className="absolute top-1/2 left-1/2 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[conic-gradient(from_200deg,var(--ramp-3),var(--ramp-5),var(--ramp-6),var(--ramp-4),var(--ramp-3))] blur-[90px]"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 0.45, scale: 1 }}
          transition={{ delay: jump, duration: 1.4, ease: ENTER }}
        />
        <motion.div
          className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5vmin] px-6 text-center"
          initial={{ opacity: 0, scale: 1.12, filter: "blur(28px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ delay: jump + 0.1, duration: 1, ease: ENTER }}
        >
          <p className="type-display max-w-full text-[clamp(2.25rem,9vw,8rem)] text-white [overflow-wrap:anywhere]">
            {target.login}
          </p>
          <p className="type-display-light text-[clamp(1.25rem,3.4vw,2.75rem)] text-white/55">
            Wrapped {target.year}
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
