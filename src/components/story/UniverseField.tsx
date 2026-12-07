"use client";

import gsap from "gsap";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { useStoryPlayback } from "./StoryContext";

export type UniverseVariant = "stack" | "arc" | "discs";

// Glossy solids in the corners, in the spirit of the Universe posters.
// GSAP brings them in and keeps them drifting; the middle stays clear for type.
export function UniverseField({ variant }: { variant: UniverseVariant }) {
  const root = useRef<HTMLDivElement>(null);
  const { playing, reduced } = useStoryPlayback();

  useEffect(() => {
    const node = root.current;
    if (!node || reduced) return;
    const context = gsap.context(() => {
      gsap.from("[data-shape]", {
        y: 70,
        scale: 0.72,
        opacity: 0,
        rotateX: 28,
        duration: 1.15,
        stagger: 0.08,
        ease: "power3.out",
      });
      gsap.to("[data-shape]", {
        y: "-=18",
        duration: 2.8,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        stagger: { each: 0.16, from: "end" },
      });
    }, node);
    return () => context.revert();
  }, [reduced]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const tweens = gsap.getTweensOf(node.querySelectorAll("[data-shape]"));
    for (const tween of tweens) {
      if (playing && !reduced) tween.resume();
      else tween.pause();
    }
  }, [playing, reduced]);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
      style={{
        perspective: "900px",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0 11%, #000 18% 86%, transparent 96%)",
        maskImage:
          "linear-gradient(to bottom, transparent 0 11%, #000 18% 86%, transparent 96%)",
      }}
    >
      {variant === "stack" ? <Stack /> : null}
      {variant === "arc" ? <Arc /> : null}
      {variant === "discs" ? <Discs /> : null}
    </div>
  );
}

function Stack() {
  const layers = ["#ff4d9a", "#d14bff", "#7a4dff", "#3d6bff"];
  return (
    <>
      <Solid
        className="absolute left-[0%] top-[14%] h-[34cqw] w-[32cqw]"
        style={{ transform: "rotateX(58deg) rotateZ(-18deg)" }}
      >
        {layers.map((color, index) => (
          <span
            key={color}
            className="absolute inset-x-[10%] block h-[24%] rounded-[50%]"
            style={{
              top: `${index * 18}%`,
              background: `radial-gradient(circle at 32% 30%, #fff 0%, ${color} 46%, #14081f 100%)`,
            }}
          />
        ))}
      </Solid>
      <Orb className="absolute right-[4%] bottom-[7%] h-[20cqw] w-[20cqw] bg-[radial-gradient(circle_at_32%_28%,#fff_0%,#b6ff4a_26%,#1f9a55_68%,#04140c_100%)]" />
    </>
  );
}

function Arc() {
  return (
    <>
      <Solid
        className="absolute -right-[22%] top-[16%] h-[62cqw] w-[62cqw] rounded-full"
        style={{
          background:
            "conic-gradient(from 210deg, #2a62ff 0%, #3ee0ff 28%, #7dff6a 52%, transparent 72%)",
          mask: "radial-gradient(farthest-side, transparent 62%, #000 64%)",
          WebkitMask:
            "radial-gradient(farthest-side, transparent 62%, #000 64%)",
        }}
      />
      <Orb className="absolute bottom-[8%] left-[6%] h-[16cqw] w-[16cqw] bg-[radial-gradient(circle_at_32%_30%,#fff_0%,#ffe14a_30%,#ff7a18_72%,#3a1204_100%)]" />
    </>
  );
}

function Discs() {
  const layers = ["#ff8a1e", "#ff4f6a", "#ff4db2", "#7a4dff"];
  return (
    <>
      <Solid
        className="absolute right-[-4%] bottom-[4%] h-[40cqw] w-[34cqw]"
        style={{ transform: "rotateX(68deg) rotateZ(16deg)" }}
      >
        {layers.map((color, index) => (
          <span
            key={color}
            className="absolute inset-x-0 block h-[22%] rounded-[50%]"
            style={{
              bottom: `${index * 16}%`,
              background: `radial-gradient(circle at 40% 32%, #fff 0%, ${color} 48%, #1a0a14 100%)`,
            }}
          />
        ))}
      </Solid>
      <Orb className="absolute top-[8%] left-[8%] h-[14cqw] w-[14cqw] bg-[radial-gradient(circle_at_30%_28%,#fff_0%,#ffe56a_34%,#ff9a1a_74%,#3a1604_100%)]" />
    </>
  );
}

function Solid({
  className,
  style,
  children,
}: {
  className: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      data-shape
      className={className}
      style={{ transformStyle: "preserve-3d", ...style }}
    >
      {children}
    </div>
  );
}

function Orb({ className }: { className: string }) {
  return <div data-shape className={`absolute rounded-full ${className}`} />;
}
