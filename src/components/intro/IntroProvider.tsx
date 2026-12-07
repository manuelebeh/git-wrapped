"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "@/i18n/navigation";
import { INTRO, introSpeed } from "@/lib/design/warp";
import { usePrefersReducedMotion } from "../story/use-prefers-reduced-motion";
import { Universe3D } from "../three/Universe3D";
import { WarpCanvas } from "./WarpCanvas";

type Phase = "idle" | "playing" | "revealing";

interface Target {
  login: string;
  year: number | string;
  /** Path of the Wrapped, without the locale. */
  href: string;
}

interface Intro {
  phase: Phase;
  start: (target: Target) => void;
}

const IntroContext = createContext<Intro>({
  phase: "idle",
  start: () => {},
});

export const useIntro = () => useContext(IntroContext);

// The opening sequence (docs/design.md §9): from the landing form to the story. It lives in the
// layout, so it keeps playing while the route changes and the GitHub data loads, and lifts when
// the story is there (and the title has been on screen long enough).
export function IntroProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [target, setTarget] = useState<Target | null>(null);

  // The hooks that read the route would stop the layout from prerendering: read the URL instead.
  const startPath = useRef("");
  const skipped = useRef(false);

  const start = useCallback(
    (next: Target) => {
      if (reduced || phase !== "idle") {
        router.push(next.href);
        return;
      }
      startPath.current = window.location.pathname;
      skipped.current = false;
      setTarget(next);
      setPhase("playing");
      router.push(next.href);
    },
    [phase, reduced, router],
  );

  // Lift once the route has changed and its loading screen is gone, not before the minimum.
  useEffect(() => {
    if (phase !== "playing") return;
    const begin = performance.now();
    const id = setInterval(() => {
      const elapsed = performance.now() - begin;
      const arrived =
        window.location.pathname !== startPath.current &&
        !document.querySelector("[data-story-pending]");
      const waited = skipped.current || elapsed >= INTRO.minimum;
      if ((waited && arrived) || elapsed >= INTRO.maximum) {
        setPhase("revealing");
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "revealing") return;
    const id = setTimeout(() => {
      setPhase("idle");
      setTarget(null);
    }, INTRO.reveal);
    return () => clearTimeout(id);
  }, [phase]);

  // Escape skips the wait (the page is still waited for); a click on the overlay does the same.
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") skipped.current = true;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  const value = useMemo(() => ({ phase, start }), [phase, start]);

  return (
    <IntroContext.Provider value={value}>
      {children}
      {target && phase !== "idle" ? (
        <IntroOverlay
          target={target}
          revealing={phase === "revealing"}
          onSkip={() => {
            skipped.current = true;
          }}
        />
      ) : null}
    </IntroContext.Provider>
  );
}

/** Renders its children once the intro no longer covers the page: their entrance plays as it lifts. */
export function IntroGate({ children }: { children: ReactNode }) {
  const { phase } = useIntro();
  return phase === "playing" ? null : children;
}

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

function IntroOverlay({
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
