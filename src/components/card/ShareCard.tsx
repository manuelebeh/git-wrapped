import {
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { COLOURS } from "@/lib/design/chapters";
import { type PopProps, SHAPES } from "../persona/persona-shapes";
import type { CardContent, CardNumber } from "./card-content";

// The share card, drawn by next/og (Satori): inline styles, flexbox only, every element with
// several children is display: flex. Provisional layout with the design tokens (#43).

export const CARD_FORMATS = {
  /** To download and post in stories. */
  story: { width: 1080, height: 1920 },
  /** Link previews (og:image). */
  link: { width: 1200, height: 630 },
} as const;

export type CardFormat = keyof typeof CARD_FORMATS;

/** Largest size, up to `max` px, at which the longest word fits `line` px (Archivo 900 at 125%). */
function fitPixels(text: string, max: number, line: number): number {
  const longest = Math.max(1, ...text.split(/\s+/).map((word) => word.length));
  return Math.min(max, Math.floor(line / (longest * 0.8)));
}

/** Translucent white, the "light" words of the story (design §2). */
const SOFT = "rgba(255,255,255,0.55)";

/** `#rrggbb` as rgba(), for the gradients. */
function alpha(hex: string, opacity: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${opacity})`;
}

const display = { fontFamily: "Mona Sans", fontWeight: 900, lineHeight: 1.05 };
const light = { fontFamily: "Mona Sans", fontWeight: 400, lineHeight: 1.15 };
const text = { fontFamily: "Mona Sans", fontWeight: 400, lineHeight: 1.3 };

function StillPop({ children }: PopProps) {
  return <g>{children}</g>;
}

/**
 * Satori takes only SVG elements inside <svg>: unfold the shapes' components (Pop, Sparkle)
 * and fragments into the elements they render.
 */
export function unfold(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(unfold);
  if (!isValidElement(node)) return node;
  const { type, props } = node as ReactElement<{ children?: ReactNode }>;
  if (typeof type === "function") {
    return unfold((type as (props: unknown) => ReactNode)(props));
  }
  if ((type as unknown) === Fragment) return unfold(props.children);
  if (props.children === undefined) return node;
  return cloneElement(node, undefined, unfold(props.children));
}

function Shapes({
  content,
  art,
  size,
}: {
  content: CardContent;
  /** The persona's 3D picture; without it the SVG shapes are drawn. */
  art: string | null;
  size: number;
}) {
  if (!content.persona) return null;
  if (art) {
    // The picture has a margin around the solids: draw it larger than its box.
    const drawn = Math.round(size * 1.3);
    return (
      <div
        style={{
          display: "flex",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* biome-ignore lint/performance/noImgElement: drawn by Satori, not the browser */}
        <img src={art} width={drawn} height={drawn} alt="" />
      </div>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      {unfold(
        SHAPES[content.persona.id]({
          Pop: StillPop,
          ink: content.ink,
          ground: COLOURS.ground,
        }),
      )}
    </svg>
  );
}

function Header({
  content,
  avatar,
  scale,
}: {
  content: CardContent;
  avatar: string | null;
  scale: number;
}) {
  const size = 112 * scale;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {avatar ? (
        // biome-ignore lint/performance/noImgElement: drawn by Satori, not the browser
        <img
          src={avatar}
          width={size}
          height={size}
          alt=""
          style={{
            borderRadius: size,
            border: `${4 * scale}px solid rgba(255,255,255,0.35)`,
          }}
        />
      ) : null}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginLeft: avatar ? 32 * scale : 0,
        }}
      >
        <span
          style={{
            ...text,
            fontWeight: 700,
            fontSize: 40 * scale,
            color: COLOURS.white,
          }}
        >
          {content.login}
        </span>
        <span style={{ ...light, fontSize: 36 * scale, color: SOFT }}>
          {content.eyebrow}
        </span>
      </div>
    </div>
  );
}

function Numbers({
  numbers,
  scale,
  width,
}: {
  numbers: CardNumber[];
  scale: number;
  width: number;
}) {
  const column = width / Math.max(numbers.length, 1);
  return (
    <div style={{ display: "flex", width }}>
      {numbers.map((number) => (
        <div
          key={number.label}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: column,
            padding: `0 ${12 * scale}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 80 * scale,
            }}
          >
            <span
              style={{
                ...display,
                fontSize: fitPixels(
                  number.value,
                  72 * scale,
                  column - 24 * scale,
                ),
                color: COLOURS.white,
              }}
            >
              {number.value}
            </span>
          </div>
          <span
            style={{
              ...text,
              fontSize: 30 * scale,
              color: SOFT,
              marginTop: 8 * scale,
              textAlign: "center",
            }}
          >
            {number.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function Middle({
  content,
  line,
  scale,
  shapes,
}: {
  content: CardContent;
  line: number;
  scale: number;
  shapes: ReactNode;
}) {
  if (!content.persona) {
    return (
      <span
        style={{
          ...display,
          fontSize: 96 * scale,
          color: COLOURS.white,
          textAlign: "center",
        }}
      >
        {content.quiet}
      </span>
    );
  }
  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      {shapes}
      <span
        style={{
          ...light,
          fontSize: 44 * scale,
          color: SOFT,
          marginTop: 40 * scale,
        }}
      >
        {content.persona.label}
      </span>
      <span
        style={{
          ...display,
          fontSize: fitPixels(content.persona.name, 150 * scale, line),
          color: COLOURS.white,
          textAlign: "center",
          marginTop: 12 * scale,
        }}
      >
        {content.persona.name}
      </span>
    </div>
  );
}

// The night sky of the story, in two glows: Copilot blue from the top, the key from below.
function frameFor(ink: string) {
  return {
    display: "flex",
    width: "100%",
    height: "100%",
    backgroundColor: COLOURS.ground,
    backgroundImage: `radial-gradient(circle at 50% 0%, rgba(70,90,240,0.55) 0%, rgba(10,11,30,0) 62%), radial-gradient(circle at 50% 105%, ${alpha(ink, 0.3)} 0%, rgba(10,11,30,0) 55%)`,
  } as const;
}

const frame = frameFor(COLOURS.pink);

export function ShareCard({
  content,
  avatar,
  art = null,
  format,
}: {
  content: CardContent;
  /** The avatar as a data URL, or null when it could not be loaded. */
  avatar: string | null;
  /** The persona's 3D picture as a data URL. */
  art?: string | null;
  format: CardFormat;
}) {
  const brand = (scale: number) => (
    <span style={{ ...display, fontSize: 36 * scale, color: SOFT }}>
      {content.brand}
    </span>
  );

  if (format === "story") {
    return (
      <div
        style={{
          ...frameFor(content.ink),
          flexDirection: "column",
          padding: 96,
        }}
      >
        <Header content={content} avatar={avatar} scale={1} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            flexGrow: 1,
          }}
        >
          <Middle
            content={content}
            line={888}
            scale={1}
            shapes={<Shapes content={content} art={art} size={560} />}
          />
        </div>
        {content.numbers.length > 0 ? (
          <Numbers numbers={content.numbers} scale={1} width={888} />
        ) : null}
        <div
          style={{ display: "flex", justifyContent: "center", marginTop: 80 }}
        >
          {brand(1)}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ ...frameFor(content.ink), padding: 56, alignItems: "center" }}
    >
      {content.persona ? (
        <div style={{ display: "flex", marginRight: 56 }}>
          <Shapes content={content} art={art} size={360} />
        </div>
      ) : null}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: "100%",
          // Satori lets a growing column widen to its text: give it its width.
          width: content.persona ? 672 : 1088,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <Header content={content} avatar={avatar} scale={0.7} />
          {brand(0.7)}
        </div>
        <Middle
          content={content}
          line={content.persona ? 640 : 1088}
          scale={0.62}
          shapes={null}
        />
        {content.numbers.length > 0 ? (
          <Numbers
            numbers={content.numbers}
            scale={0.62}
            width={content.persona ? 672 : 1088}
          />
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
    </div>
  );
}

/** The card shown when there is no Wrapped: unknown user, organization, error, rate limit. */
export function FallbackCard({
  brand,
  tagline,
}: {
  brand: string;
  tagline: string;
}) {
  return (
    <div
      style={{
        ...frame,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 64,
      }}
    >
      <span style={{ ...display, fontSize: 120, color: COLOURS.white }}>
        {brand}
      </span>
      <span
        style={{ ...light, fontSize: 48, color: COLOURS.white, marginTop: 24 }}
      >
        {tagline}
      </span>
    </div>
  );
}
