/** Copilot sky hues (docs/design.md §5). Shared by the CSS skies and the share cards. */
export const SKY_HUES = ["violet", "blue", "magenta", "teal", "ember"] as const;

export type SkyHue = (typeof SKY_HUES)[number];

export function isSkyHue(value: string | null | undefined): value is SkyHue {
  return (SKY_HUES as readonly string[]).includes(value ?? "");
}
