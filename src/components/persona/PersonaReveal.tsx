"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { Key } from "@/lib/design/chapters";
import { sound } from "@/lib/sound/engine";
import type { PersonaId } from "@/lib/stats/types";
import { Body, Reveal } from "../story/primitives";
import { useStoryPlayback } from "../story/StoryContext";
import { Universe3D } from "../three/Universe3D";
import { PersonaShapes } from "./PersonaShapes";

// The persona reveal (slide 9, US-12): a short build-up, then the persona's 3D composition
// (its SVG shapes without WebGL), the name and one line with the user's own number.
export function PersonaReveal({
  id,
  colour,
  intro,
  name,
  nameSize,
  line,
}: {
  id: PersonaId;
  colour: Key;
  intro: string;
  name: string;
  nameSize: string;
  line: ReactNode;
}) {
  const { playing, reduced } = useStoryPlayback();
  useRevealSound(colour, playing, reduced);
  return (
    <div
      data-key={colour}
      className="flex w-full flex-col items-center text-white"
    >
      <Reveal>
        <p className="type-display-light text-headline text-center">{intro}</p>
      </Reveal>
      <Reveal order={4}>
        <Universe3D
          scene={`persona-${id}`}
          paused={!playing}
          reduced={reduced}
          className="mt-[2cqw] -mb-[4cqw] size-[56cqw]"
          fallback={<PersonaShapes id={id} className="size-full" />}
        />
      </Reveal>
      <Reveal order={8}>
        <h2
          className="type-display mt-[6cqw] text-center text-balance"
          style={{ fontSize: nameSize }}
        >
          {name}
        </h2>
      </Reveal>
      <Body delay={1800}>{line}</Body>
    </div>
  );
}

/** When the name lands (Reveal order 8). */
const REVEAL_MS = 800;

// A snare roll while the build-up line shows, then the reveal in the persona's own chord and
// the whole band coming in on it (design §8). Leaving the slide early cancels the hit.
function useRevealSound(colour: Key, playing: boolean, reduced: boolean) {
  const start = useRef({ playing, reduced });
  useEffect(() => {
    const { playing: live, reduced: still } = start.current;
    if (!live) return;
    const hit = () => {
      sound.play("reveal", { key: colour });
      sound.music.drop("you");
    };
    if (still) {
      hit();
      return;
    }
    sound.play("riser", { length: REVEAL_MS / 1000 });
    const timer = window.setTimeout(hit, REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [colour]);
}
