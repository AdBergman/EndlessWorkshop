import { useSyncExternalStore } from "react";

const query = "(max-width: 1100px)";

/** Whether the window is too narrow for a panel beside a table. The same width as in Inspector.module.css. */
export function useNarrow(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false);
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}
