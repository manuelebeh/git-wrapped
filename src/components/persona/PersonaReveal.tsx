"use client";

import type { ReactNode } from "react";
import type { Key } from "@/lib/design/chapters";
import type { PersonaId } from "@/lib/stats/types";
import { Body, Reveal } from "../story/primitives";
import { useStoryPlayback } from "../story/StoryContext";
import { PersonaShapes } from "./PersonaShapes";

// The persona reveal (slide 9, US-12): a short build-up, then the shapes, the name and one
// line with the user's own number, all in the persona's key.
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
  const { reduced } = useStoryPlayback();
  return (
    <div
      data-key={colour}
      className="flex w-full flex-col items-center text-key"
    >
      <Reveal>
        <p className="type-display-light text-headline text-center">{intro}</p>
      </Reveal>
      <Reveal order={4}>
        <PersonaShapes
          id={id}
          reduced={reduced}
          className="mt-[6cqw] size-[46cqw]"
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
