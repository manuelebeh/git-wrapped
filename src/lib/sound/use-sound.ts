"use client";

import { useSyncExternalStore } from "react";
import { sound } from "./engine";

/** Whether sound is on; off on the server and during hydration, then the stored choice. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(sound.subscribe, sound.enabled, () => false);
}
