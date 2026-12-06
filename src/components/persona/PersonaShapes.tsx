"use client";

import { motion, type TargetAndTransition } from "motion/react";
import type { ReactNode } from "react";
import { EASE } from "@/lib/design/motion";
import type { PersonaId } from "@/lib/stats/types";

// Pop shapes of each persona (US-12): SVG in the persona's key (currentColor), drawn in
// code. Each shape pops in once, without overshoot (design §6), then idles in a slow loop.
// Still with reduced motion. Decorative: hidden from screen readers.

const GROUND = "var(--ground)";

/**
 * A point on a circle, rounded: Node and the browser can differ in the last digit of
 * Math.cos and Math.sin, which would break hydration.
 */
function ray(
  centre: number,
  radius: number,
  degrees: number,
  axis: "cos" | "sin",
) {
  const value = centre + radius * Math[axis]((degrees * Math.PI) / 180);
  return Math.round(value * 100) / 100;
}

interface PopProps {
  /** Order of appearance. */
  order?: number;
  /** Slow loop once in place: keyframes for motion. */
  idle?: TargetAndTransition;
  /** Seconds of one idle cycle. */
  cycle?: number;
  /** Pivot of the idle loop in the shape's box, 0 to 1 (default: its centre). */
  origin?: [number, number];
  reduced: boolean;
  children: ReactNode;
}

function Pop({
  order = 0,
  idle,
  cycle = 4,
  origin = [0.5, 0.5],
  reduced,
  children,
}: PopProps) {
  return (
    <motion.g
      style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
      initial={reduced ? false : { scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{
        delay: 0.25 + order * 0.12,
        duration: 0.55,
        ease: EASE.enter,
      }}
    >
      <motion.g
        style={{
          transformBox: "fill-box",
          originX: origin[0],
          originY: origin[1],
        }}
        animate={reduced || !idle ? undefined : idle}
        transition={{
          duration: cycle,
          repeat: Number.POSITIVE_INFINITY,
          repeatType: "mirror",
          ease: "easeInOut",
          delay: 0.9 + order * 0.12,
        }}
      >
        {children}
      </motion.g>
    </motion.g>
  );
}

/** A four-point sparkle centred on (x, y). */
function Sparkle({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r * 0.22;
  return (
    <path
      d={`M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`}
      fill="currentColor"
    />
  );
}

type Shapes = (reduced: boolean) => ReactNode;

const twinkle = { opacity: [1, 0.35] };
const float = { y: [0, -6] };
const sway = { rotate: [-6, 6] };

const SHAPES: Record<PersonaId, Shapes> = {
  "night-owl": (reduced) => (
    <>
      <Pop reduced={reduced} idle={sway} cycle={5}>
        <circle cx="100" cy="100" r="52" fill="currentColor" />
        <circle cx="124" cy="84" r="46" fill={GROUND} />
      </Pop>
      {[
        [40, 44, 9],
        [162, 52, 7],
        [48, 158, 6],
        [158, 150, 10],
      ].map(([x, y, r], i) => (
        <Pop
          key={`${x}-${y}`}
          order={i + 1}
          reduced={reduced}
          idle={twinkle}
          cycle={1.6 + i * 0.4}
        >
          <Sparkle x={x} y={y} r={r} />
        </Pop>
      ))}
    </>
  ),
  "early-bird": (reduced) => (
    <>
      <Pop reduced={reduced} idle={{ rotate: [0, 30] }} cycle={6}>
        <g stroke="currentColor" strokeWidth="7" strokeLinecap="round">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
            <line
              key={a}
              x1={ray(100, 62, a, "cos")}
              y1={ray(110, 62, a, "sin")}
              x2={ray(100, 80, a, "cos")}
              y2={ray(110, 80, a, "sin")}
            />
          ))}
        </g>
      </Pop>
      <Pop order={1} reduced={reduced} idle={float} cycle={3}>
        <circle cx="100" cy="110" r="46" fill="currentColor" />
      </Pop>
      <Pop order={2} reduced={reduced}>
        <rect
          x="20"
          y="150"
          width="160"
          height="10"
          rx="5"
          fill="currentColor"
          opacity="0.5"
        />
      </Pop>
    </>
  ),
  marathoner: (reduced) => (
    <>
      {[78, 58, 38].map((r, i) => (
        <Pop key={r} order={i} reduced={reduced}>
          <circle
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            opacity={1 - i * 0.25}
          />
        </Pop>
      ))}
      <Pop order={3} reduced={reduced} idle={{ rotate: [0, 360] }} cycle={7}>
        <circle cx="100" cy="100" r="78" fill="none" />
        <circle cx="178" cy="100" r="11" fill="currentColor" />
      </Pop>
    </>
  ),
  "weekend-warrior": (reduced) => (
    <>
      <Pop reduced={reduced} idle={{ rotate: [-8, 4] }} cycle={4}>
        <rect
          x="34"
          y="52"
          width="76"
          height="76"
          rx="16"
          fill="currentColor"
        />
      </Pop>
      <Pop order={1} reduced={reduced} idle={{ rotate: [6, -6] }} cycle={4.5}>
        <rect
          x="92"
          y="78"
          width="76"
          height="76"
          rx="16"
          fill="currentColor"
          opacity="0.55"
        />
      </Pop>
      <Pop order={2} reduced={reduced} idle={twinkle} cycle={1.8}>
        <Sparkle x={160} y={42} r={14} />
      </Pop>
      <Pop order={3} reduced={reduced} idle={twinkle} cycle={2.2}>
        <Sparkle x={42} y={160} r={10} />
      </Pop>
    </>
  ),
  guardian: (reduced) => (
    <>
      <Pop reduced={reduced} idle={float} cycle={3.5}>
        <path
          d="M100 26L160 48V98C160 136 134 162 100 176C66 162 40 136 40 98V48Z"
          fill="currentColor"
        />
      </Pop>
      <Pop order={1} reduced={reduced}>
        <path
          d="M72 100L92 120L130 80"
          fill="none"
          stroke={GROUND}
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Pop>
    </>
  ),
  polyglot: (reduced) => (
    <>
      {[
        { x: 24, y: 38, w: 92, h: 56, tail: "M44 94L40 112L62 94" },
        { x: 96, y: 74, w: 82, h: 50, tail: "M156 124L162 140L142 124" },
        { x: 40, y: 124, w: 66, h: 42, tail: "M60 166L56 180L74 166" },
      ].map((b, i) => (
        <Pop
          key={b.x}
          order={i}
          reduced={reduced}
          idle={float}
          cycle={2.6 + i * 0.5}
        >
          <g fill="currentColor" opacity={1 - i * 0.22}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="18" />
            <path d={b.tail} />
          </g>
        </Pop>
      ))}
    </>
  ),
  builder: (reduced) => (
    <>
      {[
        { x: 40, y: 128, w: 120 },
        { x: 56, y: 88, w: 88 },
        { x: 74, y: 48, w: 52 },
      ].map((b, i) => (
        <Pop
          key={b.y}
          order={i}
          reduced={reduced}
          idle={i === 2 ? float : undefined}
          cycle={2.4}
        >
          <rect
            x={b.x}
            y={b.y}
            width={b.w}
            height="36"
            rx="8"
            fill="currentColor"
            opacity={1 - i * 0.2}
          />
        </Pop>
      ))}
    </>
  ),
  metronome: (reduced) => (
    <>
      <Pop reduced={reduced}>
        <path
          d="M70 172L88 36H112L130 172Z"
          fill="currentColor"
          opacity="0.45"
        />
      </Pop>
      <Pop
        order={1}
        reduced={reduced}
        idle={{ rotate: [-24, 24] }}
        cycle={1.2}
        origin={[0.5, 1]}
      >
        <rect x="96" y="48" width="8" height="112" rx="4" fill="currentColor" />
        <rect x="86" y="78" width="28" height="18" rx="5" fill="currentColor" />
      </Pop>
    </>
  ),
  sprinter: (reduced) => (
    <>
      <Pop reduced={reduced} idle={{ x: [0, 6] }} cycle={0.9}>
        <path d="M112 20L58 108H96L82 180L146 86H106Z" fill="currentColor" />
      </Pop>
      {[60, 92, 124].map((y, i) => (
        <Pop
          key={y}
          order={i + 1}
          reduced={reduced}
          idle={{ opacity: [0.9, 0.3] }}
          cycle={0.8 + i * 0.2}
        >
          <rect
            x={14 + i * 6}
            y={y}
            width={36 - i * 6}
            height="8"
            rx="4"
            fill="currentColor"
            opacity="0.6"
          />
        </Pop>
      ))}
    </>
  ),
  comeback: (reduced) => (
    <>
      <Pop reduced={reduced} idle={float} cycle={2.6}>
        <path
          d="M40 150C40 90 90 60 150 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path d="M134 36L170 64L134 92Z" fill="currentColor" />
      </Pop>
      <Pop order={1} reduced={reduced} idle={twinkle} cycle={1.7}>
        <Sparkle x={58} y={56} r={14} />
      </Pop>
    </>
  ),
  collaborator: (reduced) => (
    <>
      {[
        [76, 82],
        [124, 82],
        [100, 124],
      ].map(([x, y], i) => (
        <Pop
          key={`${x}-${y}`}
          order={i}
          reduced={reduced}
          idle={float}
          cycle={2.8 + i * 0.4}
        >
          <circle
            cx={x}
            cy={y}
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            opacity={1 - i * 0.2}
          />
        </Pop>
      ))}
    </>
  ),
  explorer: (reduced) => (
    <>
      <Pop reduced={reduced}>
        <circle
          cx="100"
          cy="100"
          r="74"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          opacity="0.5"
        />
      </Pop>
      <Pop order={1} reduced={reduced} idle={{ rotate: [-20, 20] }} cycle={3}>
        <path d="M100 30L114 100L100 170L86 100Z" fill="currentColor" />
        <path
          d="M30 100L100 88L170 100L100 112Z"
          fill="currentColor"
          opacity="0.5"
        />
      </Pop>
    </>
  ),
  minimalist: (reduced) => (
    <>
      <Pop reduced={reduced} idle={{ scale: [1, 1.06] }} cycle={3}>
        <circle
          cx="100"
          cy="100"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
        />
      </Pop>
      <Pop order={1} reduced={reduced} idle={float} cycle={2.4}>
        <circle cx="100" cy="100" r="12" fill="currentColor" />
      </Pop>
    </>
  ),
};

export function PersonaShapes({
  id,
  reduced,
  className,
}: {
  id: PersonaId;
  reduced: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={className}
      overflow="visible"
    >
      {SHAPES[id](reduced)}
    </svg>
  );
}
