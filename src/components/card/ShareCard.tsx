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

function Shapes({ content, size }: { content: CardContent; size: number }) {
  if (!content.persona) return null;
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
            border: `${6 * scale}px solid ${content.ink}`,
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
        <span style={{ ...light, fontSize: 36 * scale, color: content.ink }}>
          {content.eyebrow}
        </span>
      </div>
    </div>
  );
}

function Numbers({
  numbers,
  ink,
  scale,
  width,
}: {
  numbers: CardNumber[];
  ink: string;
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
          <span
            style={{
              ...display,
              fontSize: fitPixels(
                number.value,
                72 * scale,
                column - 24 * scale,
              ),
              color: ink,
            }}
          >
            {number.value}
          </span>
          <span
            style={{
              ...text,
              fontSize: 30 * scale,
              color: ink,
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
          color: content.ink,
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
          color: content.ink,
          marginTop: 40 * scale,
        }}
      >
        {content.persona.label}
      </span>
      <span
        style={{
          ...display,
          fontSize: fitPixels(content.persona.name, 150 * scale, line),
          color: content.ink,
          textAlign: "center",
          marginTop: 12 * scale,
        }}
      >
        {content.persona.name}
      </span>
    </div>
  );
}

const frame = {
  display: "flex",
  width: "100%",
  height: "100%",
  backgroundColor: COLOURS.ground,
} as const;

export function ShareCard({
  content,
  avatar,
  format,
}: {
  content: CardContent;
  /** The avatar as a data URL, or null when it could not be loaded. */
  avatar: string | null;
  format: CardFormat;
}) {
  const brand = (scale: number) => (
    <span style={{ ...display, fontSize: 36 * scale, color: content.ink }}>
      {content.brand}
    </span>
  );

  if (format === "story") {
    return (
      <div style={{ ...frame, flexDirection: "column", padding: 96 }}>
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
            shapes={<Shapes content={content} size={560} />}
          />
        </div>
        {content.numbers.length > 0 ? (
          <Numbers
            numbers={content.numbers}
            ink={content.ink}
            scale={1}
            width={888}
          />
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
    <div style={{ ...frame, padding: 56, alignItems: "center" }}>
      {content.persona ? (
        <div style={{ display: "flex", marginRight: 56 }}>
          <Shapes content={content} size={360} />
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
            ink={content.ink}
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
      <span style={{ ...display, fontSize: 120, color: COLOURS.green }}>
        {brand}
      </span>
      <span
        style={{ ...light, fontSize: 48, color: COLOURS.green, marginTop: 24 }}
      >
        {tagline}
      </span>
    </div>
  );
}
