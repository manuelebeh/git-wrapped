import { cacheLife } from "next/cache";

const AVATAR_HOST = "avatars.githubusercontent.com";

/**
 * The avatar as a data URL, so a slow or failed download leaves the card without it instead
 * of failing the image. Only from GitHub's avatar host. Cached by URL (the URL carries the
 * avatar's version), for hours, or minutes when the download failed: every format and colour
 * of a card would otherwise download it again.
 */
export async function loadAvatar(url: string): Promise<string | null> {
  "use cache";
  const avatar = await downloadAvatar(url);
  if (avatar) cacheLife("hours");
  else cacheLife("minutes");
  return avatar;
}

async function downloadAvatar(url: string): Promise<string | null> {
  try {
    const avatar = new URL(url);
    if (avatar.protocol !== "https:" || avatar.hostname !== AVATAR_HOST) {
      return null;
    }
    // Large enough for the picture of the share card (design §13), about 700 px wide.
    avatar.searchParams.set("s", "460");
    const response = await fetch(avatar, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/png";
    if (!type.startsWith("image/")) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
