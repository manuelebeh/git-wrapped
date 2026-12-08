/**
 * Runs `task` once the browser is idle (after the first paint and hydration), so heavy
 * chunks stay off the critical path. Falls back to a timeout where requestIdleCallback is
 * missing (older Safari). Returns a cancel function, for an effect's cleanup.
 */
export function whenIdle(task: () => void, timeout = 2000): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(task, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, timeout / 2);
  return () => window.clearTimeout(id);
}
