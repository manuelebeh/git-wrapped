"use client";

import dynamic from "next/dynamic";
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
import { whenIdle } from "@/lib/browser/idle";
import { INTRO } from "@/lib/design/warp";
import { installAudioUnlock } from "@/lib/sound/context";
import { usePrefersReducedMotion } from "../story/use-prefers-reduced-motion";

// The overlay (motion, the warp canvas, the 3D title card) is only needed once the form is
// sent: its chunk stays off the first load and is fetched while the browser is idle.
const loadOverlay = () => import("./IntroOverlay");
const IntroOverlay = dynamic(loadOverlay, { ssr: false });

type Phase = "idle" | "playing" | "revealing";

export interface Target {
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

  useEffect(() => {
    if (reduced) return;
    return whenIdle(() => void loadOverlay());
  }, [reduced]);

  // The form's submit is the gesture that lets the intro and the story make sound.
  useEffect(() => installAudioUnlock(), []);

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
