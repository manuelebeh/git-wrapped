"use client";

import { useSyncExternalStore } from "react";

// Whether the logo's opening is over (docs/design.md §12). The landing's 3D solids wait for it.
// It plays once per visit: the flag is kept for the tab's session, on the device only.

export const SEEN_KEY = "gw-logo-seen";

let done = false;
const listeners = new Set<() => void>();

export function splashDone(): boolean {
  return done;
}

export function seenThisVisit(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null;
  } catch {
    // Storage refused: the opening just plays.
    return false;
  }
}

export function endSplash() {
  done = true;
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {}
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSplashDone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => done,
    () => false,
  );
}
