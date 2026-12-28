import { useLayoutEffect, useRef } from "react";

/**
 * The row that was pressed stays where it is on the screen, also when the details of a row above it close and everything under them moves up.
 * @returns to be told what is pressed, before anything changes
 */
export function useHeldRow(openKey: string | undefined) {
  const held = useRef<{ row: Element; top: number; scrolled: number }>(undefined);

  useLayoutEffect(() => {
    const { row, top, scrolled } = held.current ?? {};
    held.current = undefined;
    // Something else can open a row later. Whoever has scrolled since then is somewhere else.
    if (!row?.isConnected || scrolled !== window.scrollY) return;
    window.scrollBy({ top: row.getBoundingClientRect().top - top!, behavior: "instant" });
  }, [openKey]);

  return (target: Element) => {
    const row = target.closest("tr");
    held.current = row ? { row, top: row.getBoundingClientRect().top, scrolled: window.scrollY } : undefined;
  };
}
