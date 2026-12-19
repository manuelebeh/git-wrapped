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

/**
 * Like `whenIdle`, but only after the page has finished loading and `delay` ms more: for the
 * decorative three.js scene, whose ~280 KB of script would otherwise run during the first
 * seconds and weigh on the total blocking time (#103). The text and the form come first.
 */
export function whenSettled(task: () => void, delay = 2500): () => void {
  let cancel = () => {};
  let timer = 0;
  const start = () => {
    timer = window.setTimeout(() => {
      cancel = whenIdle(task);
    }, delay);
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    window.removeEventListener("load", start);
    window.clearTimeout(timer);
    cancel();
  };
}
