"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { INTRO, introSpeed } from "@/lib/design/warp";
import { whenRunning } from "@/lib/sound/context";
import { sound } from "@/lib/sound/engine";
import { Universe3D } from "../three/Universe3D";
import { EdgeLens } from "./EdgeLens";
import type { Target } from "./IntroProvider";
import { WarpCanvas } from "./WarpCanvas";

// The opening sequence's overlay (docs/design.md §9), loaded on demand by IntroProvider.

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
  // The stars' build and the jump, on the audio clock so the hit lands on the flash (design §8).
  // The submit's gesture may still be starting the audio: catch up on the time it took.
  useEffect(() => {
    const mounted = performance.now();
    return whenRunning(() => {
      const late = (performance.now() - mounted) / 1000;
      if (late > jump) return;
      if (jump - late > 0.4) sound.play("warp", { length: jump - late });
      sound.play("jump", { delay: jump - late });
    });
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
        {/* Stars, solids, flash, ribbons and the orb pass through the lens.
            The name stays DOM, in the safe zone, so it stays sharp. */}
        <EdgeLens>
          <WarpCanvas speed={introSpeed} reduced={false} />
          {ring ? (
            <Universe3D scene="intro" snapshot className="absolute inset-0" />
          ) : null}
        </EdgeLens>

        {/* Before the jump: the login, a quiet label that the stars overtake. */}
        <motion.p
          className="type-display-light pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-xl tracking-[0.3em] text-white sm:text-3xl"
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

        <motion.div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-[1.5vmin] px-6 text-center"
          initial={{ opacity: 0, scale: 1.12, filter: "blur(28px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ delay: jump + 0.1, duration: 1, ease: ENTER }}
        >
          <p className="type-display max-w-full text-[clamp(2.25rem,9vw,8rem)] text-white [overflow-wrap:anywhere]">
            {target.login}
          </p>
          <p className="type-display-light text-[clamp(1.25rem,3.4vw,2.75rem)] text-white/55">
            {t("subtitle", { year: target.year })}
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}
