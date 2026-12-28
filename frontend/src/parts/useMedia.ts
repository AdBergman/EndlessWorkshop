import { useCallback, useSyncExternalStore } from "react";

/** Windows in which a table is laid out as blocks. The same width stands in the CSS modules. */
export const phone = "(max-width: 850px)";

/** Whether the window is like that at the moment: `useMedia(phone)`. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia?.(query);
      media?.addEventListener("change", onChange);
      return () => media?.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false);
}
