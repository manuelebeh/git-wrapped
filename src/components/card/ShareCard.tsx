import {
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { COLOURS } from "@/lib/design/chapters";
import type { SkyHue } from "@/lib/design/sky";
import {
  LOGO_BOOKMARK,
  LOGO_DISC,
  LOGO_HEIGHT,
  LOGO_WIDTH,
} from "../brand/logo-paths";
import { type PopProps, SHAPES } from "../persona/persona-shapes";
import type {
  CardBlock,
  CardContent,
  CardMonth,
  CardNumber,
  CardPage,
} from "./card-content";
import type { CardKind } from "./card-url";
import { HUE_INK } from "./vs-content";

// The share card, drawn by next/og (Satori): inline styles, flexbox only, every element with
// several children is display: flex. Values: docs/design.md §13.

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
/** The same words where they sit on the background itself, not on glass. */
const BRIGHT = "rgba(255,255,255,0.75)";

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

/** Dark glass over the background, so what it holds is read against the ground. */
function panel(scale: number) {
  return {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    backgroundColor: "rgba(10,11,30,0.72)",
    border: `${2 * scale}px solid rgba(255,255,255,0.14)`,
    borderRadius: 28 * scale,
  } as const;
}

function Header({
  content,
  avatar,
  scale,
  width,
}: {
  content: CardContent;
  avatar: string | null;
  scale: number;
  width: number;
}) {
  const size = 96 * scale;
  return (
    <div
      style={{
        ...panel(scale),
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        width,
        padding: `${16 * scale}px ${24 * scale}px`,
      }}
    >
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
              border: `${3 * scale}px solid rgba(255,255,255,0.35)`,
              marginRight: 24 * scale,
            }}
          />
        ) : null}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span
            style={{
              ...text,
              fontWeight: 700,
              // A login has up to 39 characters.
              fontSize: Math.min(
                40 * scale,
                Math.floor((width * 0.85) / Math.max(content.login.length, 1)),
              ),
              color: COLOURS.white,
            }}
          >
            {content.login}
          </span>
          <span style={{ ...light, fontSize: 30 * scale, color: SOFT }}>
            {content.eyebrow}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        <Logo height={44 * scale} />
        <span
          style={{
            ...display,
            fontSize: 30 * scale,
            color: COLOURS.white,
            marginLeft: 12 * scale,
          }}
        >
          {content.brand}
        </span>
      </div>
    </div>
  );
}

function Persona({
  content,
  art,
  size,
  line,
  scale,
}: {
  content: CardContent;
  art: string | null;
  size: number;
  line: number;
  scale: number;
}) {
  if (!content.persona) return null;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: line,
      }}
    >
      <Shapes content={content} art={art} size={size} />
      <span
        style={{
          ...light,
          fontSize: 32 * scale,
          color: BRIGHT,
          marginTop: 16 * scale,
        }}
      >
        {content.persona.label}
      </span>
      <span
        style={{
          ...display,
          fontSize: fitPixels(content.persona.name, 104 * scale, line),
          color: COLOURS.white,
          textAlign: "center",
        }}
      >
        {content.persona.name}
      </span>
    </div>
  );
}

function Tiles({
  numbers,
  width,
  height,
  gap,
  scale,
}: {
  numbers: CardNumber[];
  width: number;
  height: number;
  gap: number;
  scale: number;
}) {
  const tile = Math.floor((width - 2 * gap) / 3);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width, gap }}>
      {numbers.map((number) => (
        <div
          key={number.label}
          style={{
            ...panel(scale),
            alignItems: "center",
            width: tile,
            height,
            padding: `0 ${12 * scale}px`,
          }}
        >
          <span
            style={{
              ...display,
              fontSize: fitPixels(number.value, 58 * scale, tile - 28 * scale),
              color: COLOURS.white,
            }}
          >
            {number.value}
          </span>
          <span
            style={{
              ...text,
              fontSize: 24 * scale,
              color: SOFT,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            {number.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Opacity of the ink for the levels 1 to 4 of the year's grid. */
const LEVELS = [0, 0.32, 0.52, 0.76, 1];

/** The year's days, one column a week, like GitHub's contribution graph. */
function Heatmap({
  weeks,
  ink,
  cell,
  gap,
}: {
  weeks: NonNullable<CardContent["heatmap"]>;
  ink: string;
  cell: number;
  gap: number;
}) {
  const step = cell + gap;
  const width = weeks.length * step - gap;
  const height = 7 * step - gap;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      {weeks
        .flatMap((week, column) =>
          week.map((level, row) => ({
            level,
            x: column * step,
            y: row * step,
          })),
        )
        .map(({ level, x, y }) =>
          level === null ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={cell}
              height={cell}
              rx={cell / 4}
              fill={level > 0 ? ink : COLOURS.white}
              fillOpacity={level > 0 ? LEVELS[level] : level === 0 ? 0.1 : 0.04}
            />
          ),
        )}
    </svg>
  );
}

function Total({
  total,
  size,
  line,
}: {
  total: CardNumber;
  size: number;
  line: number;
}) {
  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <span
        style={{
          ...display,
          fontSize: fitPixels(total.value, size, line),
          lineHeight: 1,
          color: COLOURS.white,
        }}
      >
        {total.value}
      </span>
      <span style={{ ...text, fontSize: size / 5, color: BRIGHT }}>
        {total.label}
      </span>
    </div>
  );
}

function Quiet({ content, size }: { content: CardContent; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <span
        style={{
          ...display,
          fontSize: size,
          color: COLOURS.white,
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {content.quiet}
      </span>
    </div>
  );
}

/** The background picture, under everything the card writes. */
function Background({
  src,
  width,
  height,
}: {
  src: string | null;
  width: number;
  height: number;
}) {
  if (!src) return null;
  return (
    // biome-ignore lint/performance/noImgElement: drawn by Satori, not the browser
    <img
      src={src}
      width={width}
      height={height}
      alt=""
      style={{ position: "absolute", top: 0, left: 0 }}
    />
  );
}

/** The part of a story card its background covers; it then fades into the ground. */
export const STORY_SKY = { width: 1080, height: 980, vivid: true } as const;

const MARGIN = 80;
const LINE = CARD_FORMATS.story.width - 2 * MARGIN;
/** Two columns of information, as far apart as this. */
const GUTTER = 40;
const COLUMN = (LINE - GUTTER) / 2;
const HERO = 820;

function Logo({ height }: { height: number }) {
  return (
    <svg
      width={(height * LOGO_WIDTH) / LOGO_HEIGHT}
      height={height}
      viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      aria-hidden="true"
    >
      <path d={LOGO_DISC} fill={COLOURS.white} fillOpacity={0.4} />
      <path d={LOGO_BOOKMARK} fill={COLOURS.white} fillOpacity={0.95} />
    </svg>
  );
}

/** The year by month, four across: the picture of the highlights card. */
function Months({ months, ink }: { months: CardMonth[]; ink: string }) {
  const cell = 22;
  const step = cell + 5;
  const width = 6 * step - 5;
  const height = 7 * step - 5;
  return (
    <div
      style={{
        ...panel(1),
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "center",
        width: LINE,
        height: HERO,
        columnGap: 56,
        rowGap: 24,
      }}
    >
      {months.map((month) => (
        <div
          key={month.label}
          style={{ display: "flex", flexDirection: "column", width }}
        >
          <span style={{ ...text, fontSize: 28, color: SOFT, marginBottom: 8 }}>
            {month.label}
          </span>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
          >
            {month.cells.map(({ column, row, level }) => (
              <rect
                key={`${column}-${row}`}
                x={column * step}
                y={row * step}
                width={cell}
                height={cell}
                rx={cell / 4}
                fill={level > 0 ? ink : COLOURS.white}
                fillOpacity={
                  level > 0 ? LEVELS[level] : level === 0 ? 0.1 : 0.04
                }
              />
            ))}
          </svg>
        </div>
      ))}
    </div>
  );
}

/** The one picture of a story card: the year by month, the avatar or the persona. */
function Hero({
  content,
  kind,
  avatar,
  art,
  ink,
}: {
  content: CardContent;
  kind: CardKind;
  avatar: string | null;
  art: string | null;
  ink: string;
}) {
  if (kind === "highlights") {
    return <Months months={content.months} ink={ink} />;
  }
  if (kind === "year" && avatar) {
    return (
      // biome-ignore lint/performance/noImgElement: drawn by Satori, not the browser
      <img
        src={avatar}
        width={740}
        height={740}
        alt=""
        style={{
          borderRadius: 32,
          border: "2px solid rgba(255,255,255,0.14)",
        }}
      />
    );
  }
  return (
    <div
      style={{
        ...panel(1),
        alignItems: "center",
        width: 760,
        height: 760,
        borderRadius: 380,
      }}
    >
      <Shapes content={content} art={art} size={550} />
    </div>
  );
}

/** A block's large value: a number or a name in display type, or a sentence. */
function valueStyle({ value = "", wide, sentence }: CardBlock) {
  const white = { color: COLOURS.white };
  if (sentence) return { ...text, ...white, fontWeight: 700, fontSize: 42 };
  if (!wide) {
    return { ...display, ...white, fontSize: fitPixels(value, 72, COLUMN) };
  }
  // A phrase may wrap; a single long name shrinks to a floor, then is cut.
  if (value.includes(" ")) {
    const size = Math.floor(LINE / (value.length * 0.62));
    return { ...display, ...white, fontSize: Math.min(72, Math.max(56, size)) };
  }
  return {
    ...display,
    ...white,
    lineHeight: 1.25,
    fontSize: Math.max(48, fitPixels(value, 72, LINE)),
    width: LINE,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
  } as const;
}

/** The labelled values under the picture, in two columns. */
function Blocks({ blocks }: { blocks: CardBlock[] }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        width: LINE,
        columnGap: GUTTER,
        rowGap: 48,
      }}
    >
      {blocks.map((block) => (
        <div
          key={block.label}
          style={{
            display: "flex",
            flexDirection: "column",
            width: block.wide ? LINE : COLUMN,
          }}
        >
          <span style={{ ...text, fontSize: 34, color: SOFT, marginBottom: 8 }}>
            {block.label}
          </span>
          {block.items?.map((item, i) => (
            <div key={item} style={{ display: "flex", width: COLUMN }}>
              <span
                style={{
                  ...text,
                  fontWeight: 700,
                  fontSize: 42,
                  color: SOFT,
                  width: 52,
                }}
              >
                {i + 1}
              </span>
              <span
                style={{
                  ...text,
                  fontWeight: 700,
                  fontSize: 42,
                  color: COLOURS.white,
                  width: COLUMN - 52,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {item}
              </span>
            </div>
          ))}
          {block.value ? (
            <span style={valueStyle(block)}>{block.value}</span>
          ) : null}
          {block.note ? (
            <span style={{ ...text, fontSize: 32, color: SOFT }}>
              {block.note}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/**
 * A card of the story format: one picture on the distorted background, its information in two
 * columns below, on the plain ground, then the logo and the site.
 */
function StoryCard({
  content,
  page,
  avatar,
  art,
  background,
  ink,
  site,
}: {
  content: CardContent;
  page: CardPage;
  avatar: string | null;
  art: string | null;
  background: string | null;
  ink: string;
  site: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: COLOURS.ground,
        padding: `${MARGIN}px ${MARGIN}px 72px`,
      }}
    >
      <Background
        src={background}
        width={STORY_SKY.width}
        height={STORY_SKY.height}
      />
      {background ? (
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            width: STORY_SKY.width,
            height: STORY_SKY.height,
            backgroundImage: `linear-gradient(180deg, ${alpha(COLOURS.ground, 0)} 68%, ${COLOURS.ground} 98%)`,
          }}
        />
      ) : null}
      {content.quiet ? (
        // The headline goes under the sky, on the plain ground.
        <div style={{ display: "flex", width: LINE, height: HERO + 120 }} />
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: LINE,
            height: HERO,
          }}
        >
          <Hero
            content={content}
            kind={page.kind}
            avatar={avatar}
            art={art}
            ink={ink}
          />
        </div>
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: LINE,
          marginTop: 56,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            columnGap: 16,
            marginBottom: 40,
          }}
        >
          <span
            style={{
              ...text,
              fontWeight: 700,
              fontSize: 34,
              color: COLOURS.white,
            }}
          >
            {`@${content.login}`}
          </span>
          <span style={{ ...text, fontSize: 34, color: SOFT }}>
            {content.eyebrow}
          </span>
        </div>
        <Blocks blocks={page.blocks} />
      </div>
      {content.quiet ? <Quiet content={content} size={88} /> : null}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          width: LINE,
          marginTop: "auto",
        }}
      >
        <Logo height={76} />
        <span
          style={{
            ...text,
            fontWeight: 700,
            fontSize: 34,
            color: COLOURS.white,
          }}
        >
          {site || content.brand}
        </span>
      </div>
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
  background = null,
  hue,
  format,
  card = "year",
  site = "",
}: {
  content: CardContent;
  /** The avatar as a data URL, or null when it could not be loaded. */
  avatar: string | null;
  /** The persona's 3D picture as a data URL. */
  art?: string | null;
  /** The sky behind the card as a data URL (card-background.ts). */
  background?: string | null;
  /** The background's colour, which the charts take too. */
  hue: SkyHue;
  format: CardFormat;
  /** Which of the story's cards; the link preview is a single picture. */
  card?: CardKind;
  /** The site's host, signed at the foot of the story's cards. */
  site?: string;
}) {
  const ink = HUE_INK[hue];
  const size = CARD_FORMATS[format];
  const frame = {
    display: "flex",
    position: "relative",
    width: "100%",
    height: "100%",
    backgroundColor: COLOURS.ground,
  } as const;

  if (format === "story") {
    return (
      <StoryCard
        content={content}
        page={
          content.pages.find((page) => page.kind === card) ?? content.pages[0]
        }
        avatar={avatar}
        art={art}
        background={background}
        ink={ink}
        site={site}
      />
    );
  }

  const column = 736;
  return (
    <div style={{ ...frame, padding: 40 }}>
      <Background src={background} {...size} />
      {content.total ? (
        <div style={{ display: "flex", width: "100%" }}>
          <div
            style={{
              ...panel(0.65),
              alignItems: "center",
              width: 360,
              marginRight: 24,
            }}
          >
            <Persona
              content={content}
              art={art}
              size={300}
              line={360}
              scale={0.7}
            />
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: column,
              height: "100%",
            }}
          >
            <Header
              content={content}
              avatar={avatar}
              scale={0.72}
              width={column}
            />
            <Total total={content.total} size={112} line={column} />
            <Tiles
              numbers={content.numbers}
              width={column}
              height={96}
              gap={12}
              scale={0.65}
            />
            {content.heatmap ? (
              <div
                style={{
                  ...panel(0.65),
                  width: column,
                  alignItems: "center",
                  padding: "12px 0",
                }}
              >
                <Heatmap weeks={content.heatmap} ink={ink} cell={10} gap={3} />
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", width: "100%" }}
        >
          <Header content={content} avatar={avatar} scale={0.72} width={1120} />
          <Quiet content={content} size={68} />
        </div>
      )}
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
