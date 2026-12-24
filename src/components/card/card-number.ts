import type { createFormatter } from "next-intl";

/**
 * A number as the cards draw it. French separates thousands with a narrow no-break space
 * (U+202F), which none of the card's fonts have: next/og then downloads a fallback font, or
 * draws an empty box when it cannot. The plain no-break space is in all of them.
 */
export function cardNumber(
  format: ReturnType<typeof createFormatter>,
  value: number,
): string {
  return format.number(value).replaceAll("\u202f", "\u00a0");
}
