// Font sizes that fit a line of text in the story frame (docs/design.md §3), in cqw.
// Plain functions, so server slides and client components can both use them.

/** Width of the usable line: the frame minus its side margins (6cqw each). */
const LINE = 88;

/**
 * The largest size, up to `max` cqw, at which `characters` characters fit on one line
 * `line` cqw wide. `em` is the average width of a character in em for the face used.
 */
export function fitSize(
  characters: number,
  max: number,
  em: number,
  line = LINE,
): string {
  const fit = line / (Math.max(characters, 1) * em);
  return `${Math.min(max, Math.floor(fit))}cqw`;
}

/** Hero numeral (Mona Sans 800, width 110%: about 0.64 em a figure), half the frame at most. */
export function heroSize(characters: number): string {
  return fitSize(characters, 50, 0.64);
}

/** Display line (Mona Sans 800, width 125%: about 0.8 em a character). */
export function displaySize(characters: number, max = 14): string {
  return fitSize(characters, max, 0.8);
}
