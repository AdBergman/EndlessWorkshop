import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * The row that was pressed stays where it is on the screen, also when the details of a row above it close and everything under them moves up.
 * @returns to be told what is pressed, before anything changes
 */
export function useHeldRow(openKey: string | undefined) {
  const held = useRef<{ row: Element; top: number }>(undefined);

  // Something else can open a row later, and whoever has scrolled since then is somewhere else. The position alone does not tell: a browser
  // changes it by itself when something above closes, but not always by enough, and says so only after the row is back in its place.
  useEffect(() => {
    const forget = () => void (held.current = undefined);
    window.addEventListener("scroll", forget);
    return () => window.removeEventListener("scroll", forget);
  }, []);

  useLayoutEffect(() => {
    const { row, top } = held.current ?? {};
    held.current = undefined;
    if (row?.isConnected) window.scrollBy({ top: row.getBoundingClientRect().top - top!, behavior: "instant" });
  }, [openKey]);

  return (target: Element) => {
    const row = target.closest("tr");
    held.current = row ? { row, top: row.getBoundingClientRect().top } : undefined;
  };
}
