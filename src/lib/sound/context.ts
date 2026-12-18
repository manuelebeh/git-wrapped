// The page's one AudioContext (docs/design.md §8). Browsers only let it start inside a user
// gesture (Safari on iOS: inside the handler itself, not after an await), so this file stays
// tiny and is loaded with the layout: the landing's submit is the gesture that unlocks it.

let context: AudioContext | null = null;
let installed = false;
const waiting = new Set<() => void>();

const GESTURES = ["pointerdown", "touchend", "click", "keydown"] as const;

export function audioContext(): AudioContext | null {
  return context;
}

/** Whether a sound scheduled now will be heard: the context runs, or is starting from a gesture. */
export function audible(): boolean {
  return context !== null && context.state === "running";
}

/** Calls `callback` once the context runs (at once if it already does). */
export function whenRunning(callback: () => void): () => void {
  if (audible()) {
    callback();
    return () => {};
  }
  waiting.add(callback);
  return () => waiting.delete(callback);
}

/** Creates or resumes the context. Call it from a user gesture. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!context) {
    const Context =
      window.AudioContext ??
      (window as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Context) return;
    context = new Context({ latencyHint: "interactive" });
    context.addEventListener("statechange", flush);
  }
  if (context.state !== "running" && !document.hidden) {
    void context.resume().then(flush, () => {});
  }
}

function flush() {
  if (!audible()) return;
  for (const callback of [...waiting]) {
    waiting.delete(callback);
    callback();
  }
}

/**
 * Listens for gestures for the life of the page: the first one starts the context, and a
 * later one restarts it if the browser stopped it (iOS does, after a call or a lock).
 */
export function installAudioUnlock() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const onGesture = () => {
    if (!context || context.state === "suspended") unlockAudio();
  };
  for (const type of GESTURES) {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  }
}
