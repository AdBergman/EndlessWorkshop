import { useCallback, useSyncExternalStore } from "react";
import { inRem } from "./inRem";

/** Windows up to that width, as `@media (max-width: 850px)` in a style sheet. */
export const upTo = (px: number) => `(max-width: ${inRem(px)})`;

/** Windows in which a table is laid out as blocks. The same width stands in the CSS modules. */
export const phone = upTo(850);

/** Windows in which nothing stands beside the page. The same width stands in the CSS modules. */
export const small = upTo(1100);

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
