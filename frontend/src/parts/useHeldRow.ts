import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * The open row stays where it is on the screen when the panel comes or goes beside the table. The rows above it get higher or
 * lower then, and would push it away.
 * @param columnsWidth the width for which the table has chosen its columns. It follows the real one a moment later
 */
export function useHeldRow(box: RefObject<HTMLDivElement | null>, columnsWidth?: number) {
  const held = useRef<{ row: Element; top: number; isInView: boolean }>(undefined);
  const lastWidths = useRef("");

  /** How far a row is under the upper edge of the box. */
  const topOf = (row: Element) => row.getBoundingClientRect().top - box.current!.getBoundingClientRect().top;
  const hold = (row: Element | undefined) => {
    if (!row) return;
    const top = topOf(row);
    const isInView = top + row.getBoundingClientRect().height > 0 && top < box.current!.clientHeight;
    held.current = { row, top, isInView };
  };

  // After every change, because the open row can stand somewhere else then.
  useLayoutEffect(() => {
    if (!box.current) return;
    const widths = `${box.current.clientWidth} ${columnsWidth}`;
    const { row, top = 0, isInView } = held.current ?? {};
    const open = box.current.querySelector("[aria-current]");
    const isMoved = widths !== lastWidths.current && isInView && row?.isConnected;
    lastWidths.current = widths;
    if (isMoved) box.current.scrollTop += topOf(row) - top;
    // The columns follow the width in a second change. It still counts from the first place, so that nothing adds up, and the
    // row that was just closed is held until then.
    if (!isMoved || (open && open !== row)) hold(open ?? row);
  });

  return {
    onPress: (target: Element) => hold(target.closest("tr, td") ?? undefined),
    onScroll: () => hold(held.current?.row),
  };
}
