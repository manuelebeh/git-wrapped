import { cacheLife } from "next/cache";

const AVATAR_HOST = "avatars.githubusercontent.com";
export const MAX_AVATAR_BYTES = 1_048_576;
const ALLOWED_AVATAR_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
]);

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

export async function downloadAvatar(url: string): Promise<string | null> {
  try {
    const avatar = new URL(url);
    if (avatar.protocol !== "https:" || avatar.hostname !== AVATAR_HOST) {
      return null;
    }
    // Large enough for the picture of the share card (design §13), about 700 px wide.
    avatar.searchParams.set("s", "460");
    const response = await fetch(avatar, {
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const rawType = response.headers.get("content-type") ?? "image/png";
    const type = rawType.split(";")[0].trim().toLowerCase();
    if (!ALLOWED_AVATAR_TYPES.has(type)) return null;
    const declared = response.headers.get("content-length");
    if (declared !== null) {
      const length = Number(declared);
      if (Number.isFinite(length) && length > MAX_AVATAR_BYTES) return null;
    }
    const bytes = await readBoundedBytes(response, MAX_AVATAR_BYTES);
    if (!bytes) return null;
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

async function readBoundedBytes(
  response: Response,
  maxBytes: number,
): Promise<Buffer | null> {
  if (!response.body) {
    const buffer = Buffer.from(await response.arrayBuffer());
    return buffer.byteLength <= maxBytes ? buffer : null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, total);
  } finally {
    reader.releaseLock();
  }
}
