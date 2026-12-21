import { COLOURS } from "@/lib/design/chapters";
import type { VsCardContent, VsCardRow, VsFormat } from "./vs-content";

// The head to head card, drawn by next/og (Satori): inline styles, flexbox only, every element
// with several children is display: flex. Three formats from one body: the story and the
// square fill the frame; the wide one stands the same card, narrower, on the ground.

const display = { fontFamily: "Mona Sans", fontWeight: 900, lineHeight: 1.05 };
const bold = { fontFamily: "Mona Sans", fontWeight: 700, lineHeight: 1.2 };
const text = { fontFamily: "Mona Sans", fontWeight: 400, lineHeight: 1.3 };

const white = (alpha: number) => `rgba(255,255,255,${alpha})`;

/**
 * The middle column of a row (its label): at least this wide, wider for a long label, with a
 * gutter on each side so a label never touches the values (fr "Mois le plus actif", pt-BR
 * "Linguagem principal").
 */
const labelColumn = (s: number) =>
  ({
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    textAlign: "center",
    minWidth: 230 * s,
    padding: `0 ${14 * s}px`,
    ...bold,
    fontSize: 17 * s,
    letterSpacing: 3 * s,
    textTransform: "uppercase",
    color: white(0.6),
  }) as const;

/** A value column: takes what the label leaves, equally on both sides, so the label stays centred. */
const valueColumn = {
  display: "flex",
  flex: 1,
  flexBasis: 0,
  minWidth: 0,
} as const;

/**
 * The font scale of a row's figures: 1 up to 7 characters ("123,456"), smaller beyond, so the
 * largest counts (millions of commits, stars of big projects) stay inside the card. Both sides
 * share it, so the row stays even.
 */
export function figureScale(left: string, right: string): number {
  return Math.min(1, 7 / Math.max(left.length, right.length, 1));
}

function Glow({ ink, format }: { ink: string; format: VsFormat }) {
  const size =
    format === "story"
      ? 1100
      : format === "square"
        ? 900
        : format === "link"
          ? 760
          : 1000;
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        top: -size * 0.45,
        left: "50%",
        marginLeft: -size / 2,
        width: size,
        height: size,
        borderRadius: size,
        backgroundImage: `radial-gradient(circle, ${ink}55 0%, rgba(10,11,30,0) 68%)`,
      }}
    />
  );
}

function Contender({
  side,
  winner,
  content,
  s,
}: {
  side: VsCardContent["left"];
  winner: boolean;
  content: VsCardContent;
  s: number;
}) {
  const size = 188 * s;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: size * 1.5,
      }}
    >
      <div style={{ display: "flex", position: "relative" }}>
        <div
          style={{
            display: "flex",
            width: size,
            height: size,
            borderRadius: size * 0.2,
            overflow: "hidden",
            border: `${5 * s}px solid ${winner ? content.ink : white(0.75)}`,
            backgroundColor: white(0.08),
          }}
        >
          {side.avatar ? (
            // biome-ignore lint/performance/noImgElement: next/og draws plain img elements
            <img
              src={side.avatar}
              alt=""
              width={size}
              height={size}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                display: "flex",
                width: "100%",
                height: "100%",
                alignItems: "center",
                justifyContent: "center",
                ...display,
                fontSize: size * 0.5,
                color: white(0.6),
              }}
            >
              {side.login.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        {winner ? (
          <div
            style={{
              position: "absolute",
              display: "flex",
              top: -20 * s,
              left: 0,
              right: 0,
              justifyContent: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                ...bold,
                fontSize: 20 * s,
                letterSpacing: 3 * s,
                textTransform: "uppercase",
                color: COLOURS.ground,
                backgroundColor: content.ink,
                borderRadius: 40,
                padding: `${6 * s}px ${16 * s}px`,
                border: `${4 * s}px solid ${COLOURS.ground}`,
              }}
            >
              {content.winnerBadge}
            </div>
          </div>
        ) : null}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 16 * s,
          maxWidth: size * 1.5,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          ...bold,
          fontSize: 30 * s,
          color: COLOURS.white,
        }}
      >
        {`@${side.login}`}
      </div>
    </div>
  );
}

function Duel({ content, s }: { content: VsCardContent; s: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 20 * s,
      }}
    >
      <Contender
        side={content.left}
        winner={content.winner === "left"}
        content={content}
        s={s}
      />
      <div
        style={{
          display: "flex",
          width: 84 * s,
          height: 84 * s,
          borderRadius: 84 * s,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: content.ink,
          color: COLOURS.ground,
          border: `${5 * s}px solid ${COLOURS.ground}`,
          marginBottom: 40 * s,
          ...display,
          fontSize: 34 * s,
        }}
      >
        {content.vsMark}
      </div>
      <Contender
        side={content.right}
        winner={content.winner === "right"}
        content={content}
        s={s}
      />
    </div>
  );
}

function Headline({ content, s }: { content: VsCardContent; s: number }) {
  const length = content.headline.length;
  const size = length <= 18 ? 92 : length <= 28 ? 74 : 56;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 22 * s,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          textAlign: "center",
          // Breaks inside a word only when it does not fit (a 39-character login), never in
          // the middle of an ordinary word ("g / ewinnt").
          wordBreak: "break-word",
          ...display,
          fontSize: size * s,
          color: COLOURS.white,
        }}
      >
        {content.headline}
      </div>
      <div
        style={{
          display: "flex",
          ...bold,
          fontSize: 30 * s,
          color: COLOURS.ground,
          backgroundColor: content.ink,
          borderRadius: 60,
          padding: `${10 * s}px ${28 * s}px`,
        }}
      >
        {content.score}
      </div>
    </div>
  );
}

function Row({ row, ink, s }: { row: VsCardRow; ink: string; s: number }) {
  const fill = (wins: boolean) =>
    row.winner === "tie" || !wins ? white(0.3) : ink;
  const number = {
    ...valueColumn,
    ...display,
    fontSize: 64 * s * figureScale(row.left, row.right),
  } as const;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            ...number,
            justifyContent: "flex-end",
            color: row.winner === "right" ? white(0.5) : COLOURS.white,
          }}
        >
          {row.left}
        </div>
        <div style={labelColumn(s)}>{row.label}</div>
        <div
          style={{
            ...number,
            justifyContent: "flex-start",
            color: row.winner === "left" ? white(0.5) : COLOURS.white,
          }}
        >
          {row.right}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          height: 20 * s,
          borderRadius: 20 * s,
          overflow: "hidden",
          border: `${3 * s}px solid ${white(0.85)}`,
          backgroundColor: COLOURS.ground,
        }}
      >
        <div
          style={{
            display: "flex",
            width: `${row.leftShare * 100}%`,
            height: "100%",
            backgroundColor: fill(row.winner === "left"),
          }}
        />
        <div
          style={{
            display: "flex",
            width: 3 * s,
            height: "100%",
            backgroundColor: white(0.85),
          }}
        />
        <div
          style={{
            display: "flex",
            flex: 1,
            height: "100%",
            backgroundColor: fill(row.winner === "right"),
          }}
        />
      </div>
    </div>
  );
}

function Info({ content, s }: { content: VsCardContent; s: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 * s }}>
      {content.info.map((row) => (
        <div
          key={row.id}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              ...valueColumn,
              justifyContent: "flex-end",
              ...bold,
              fontSize: 28 * s,
              color: white(0.85),
            }}
          >
            {row.left}
          </div>
          <div style={labelColumn(s)}>{row.label}</div>
          <div
            style={{
              ...valueColumn,
              justifyContent: "flex-start",
              ...bold,
              fontSize: 28 * s,
              color: white(0.85),
            }}
          >
            {row.right}
          </div>
        </div>
      ))}
    </div>
  );
}

function Body({
  content,
  s,
  info,
}: {
  content: VsCardContent;
  s: number;
  info: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        justifyContent: "space-between",
        alignItems: "stretch",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          ...bold,
          fontSize: 22 * s,
          letterSpacing: 5 * s,
          textTransform: "uppercase",
          color: white(0.6),
        }}
      >
        {content.eyebrow}
      </div>
      <Duel content={content} s={s} />
      <Headline content={content} s={s} />
      <div style={{ display: "flex", flexDirection: "column", gap: 26 * s }}>
        {content.rows.map((row) => (
          <Row key={row.id} row={row} ink={content.ink} s={s} />
        ))}
      </div>
      {info ? <Info content={content} s={s} /> : null}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          ...text,
          fontWeight: 700,
          fontSize: 26 * s,
          color: white(0.7),
        }}
      >
        {`${content.brand} ${content.year}`}
      </div>
    </div>
  );
}

const frame = {
  display: "flex",
  position: "relative",
  width: "100%",
  height: "100%",
  backgroundColor: COLOURS.ground,
  overflow: "hidden",
} as const;

export function VsShareCard({
  content,
  format,
}: {
  content: VsCardContent;
  format: VsFormat;
}) {
  if (format === "story") {
    return (
      <div style={{ ...frame, padding: "96px 72px" }}>
        <Glow ink={content.ink} format={format} />
        <Body content={content} s={1.25} info />
      </div>
    );
  }

  if (format === "square") {
    return (
      <div style={{ ...frame, padding: "56px 64px" }}>
        <Glow ink={content.ink} format={format} />
        <Body content={content} s={0.78} info={false} />
      </div>
    );
  }

  if (format === "link") return <LinkCard content={content} />;

  // Wide: the year huge and faint behind, the card standing on it.
  return (
    <div
      style={{
        ...frame,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Glow ink={content.ink} format={format} />
      <div
        style={{
          position: "absolute",
          display: "flex",
          top: 280,
          left: 0,
          right: 0,
          justifyContent: "center",
          ...display,
          fontSize: 520,
          letterSpacing: -10,
          color: `${content.ink}22`,
        }}
      >
        {String(content.year)}
      </div>
      <div
        style={{
          display: "flex",
          width: 620,
          height: 960,
          padding: "52px 44px",
          borderRadius: 48,
          border: `3px solid ${content.ink}`,
          backgroundColor: COLOURS.ground,
        }}
      >
        <Body content={content} s={0.56} info />
      </div>
    </div>
  );
}

/**
 * The link preview, 1200×630: the duel, the headline and the score on the left, the four rounds
 * on the right. No informative rows: a preview is read in a second.
 */
function LinkCard({ content }: { content: VsCardContent }) {
  const s = 0.62;
  return (
    <div style={{ ...frame, padding: "52px 64px", gap: 56 }}>
      <Glow ink={content.ink} format="link" />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 470,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            ...bold,
            fontSize: 22 * s,
            letterSpacing: 5 * s,
            textTransform: "uppercase",
            color: white(0.6),
          }}
        >
          {content.eyebrow}
        </div>
        <Duel content={content} s={s} />
        <Headline content={content} s={s} />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            ...text,
            fontWeight: 700,
            fontSize: 26 * s,
            color: white(0.7),
          }}
        >
          {`${content.brand} ${content.year}`}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          gap: 34 * s,
          paddingLeft: 48,
          borderLeft: `2px solid ${white(0.12)}`,
        }}
      >
        {content.rows.map((row) => (
          <Row key={row.id} row={row} ink={content.ink} s={s * 1.05} />
        ))}
      </div>
    </div>
  );
}
