/* What a window hands on to itself when it is loaded again, or come back to from another site. It is gone with the window. */

const nameOf = (name: string) => `left-${name}`;

/** Keeps what is asked for at the moment when the window goes. */
export function keepForReload(name: string, value: () => unknown): () => void {
  const onLeave = () => {
    try {
      // First, because the new one can be too big to be kept, and an older one would then come back in its place.
      sessionStorage.removeItem(nameOf(name));
      sessionStorage.setItem(nameOf(name), JSON.stringify(value()));
    } catch {
      // Without it a page begins at its top.
    }
  };
  window.addEventListener("pagehide", onLeave);
  return () => window.removeEventListener("pagehide", onLeave);
}

/** What was kept. Undefined for a page that somebody opens, even if the same window had it before. */
export function keptBefore<T>(name: string): T | undefined {
  const [how] = performance.getEntriesByType?.("navigation") ?? [];
  if (!how || !["reload", "back_forward"].includes((how as PerformanceNavigationTiming).type)) return undefined;
  try {
    return JSON.parse(sessionStorage.getItem(nameOf(name)) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}
