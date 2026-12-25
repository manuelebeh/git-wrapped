"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** Whether the browser exposes the Web Share API. */
export function canUseNativeShare(): boolean {
  return (
    typeof navigator !== "undefined" && typeof navigator.share === "function"
  );
}

/** The browser has a share sheet. Read after hydration: the server never has one. */
export function useCanShare(): boolean {
  return useSyncExternalStore(noSubscribe, canUseNativeShare, () => false);
}

/** Fetches a share card image as a File when the browser supports sharing files. */
export async function fetchShareFile(
  imageUrl: string,
  fileName: string,
  signal?: AbortSignal,
): Promise<File | null> {
  try {
    const response = await fetch(imageUrl, { signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    const image = new File([blob], fileName, { type: blob.type });
    if (!navigator.canShare?.({ files: [image] })) return null;
    return image;
  } catch {
    return null;
  }
}

/** Pre-fetches the share card image ahead of the tap (Safari requires synchronous navigator.share). */
export function useShareFile(
  enabled: boolean,
  imageUrl: string,
  fileName: string,
): File | null {
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!enabled) {
      setFile(null);
      return;
    }
    const controller = new AbortController();
    // Never leave the previous card's picture attached to the share sheet.
    setFile(null);
    fetchShareFile(imageUrl, fileName, controller.signal).then((image) => {
      if (!controller.signal.aborted && image) setFile(image);
    });
    return () => {
      controller.abort();
    };
  }, [enabled, imageUrl, fileName]);

  return file;
}

/** Boolean copied indicator that resets automatically after `durationMs`. */
export function useCopied(durationMs = 2500) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), durationMs);
    return () => clearTimeout(timer);
  }, [copied, durationMs]);

  return [copied, setCopied] as const;
}
