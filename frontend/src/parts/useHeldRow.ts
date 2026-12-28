import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * The open row stays where it is on the screen when the panel comes or goes beside the table. The rows above it get higher or
 * lower then, and would push it away. When it is out of view, the first row in view stays.
 * @param columnsWidth the width for which the table has chosen its columns. It follows the real one a moment later
 */
export function useHeldRow(box: RefObject<HTMLDivElement | null>, columnsWidth?: number) {
  const held = useRef<{ row: Element; top: number; open: Element | null }>(undefined);
  const lastWidths = useRef("");
  const hadRows = useRef(false);

  /** How far a row is under the upper edge of the box. */
  const topOf = (row: Element) => row.getBoundingClientRect().top - box.current!.getBoundingClientRect().top;
  const openRow = () => box.current!.querySelector("[aria-current]");
  const hold = (wanted: Element | null | undefined) => {
    // The head and the heading of a group stay in view above the rows and cover some.
    const covered = parseFloat(getComputedStyle(box.current!).scrollPaddingTop) || 0;
    const isInView = wanted && topOf(wanted) + wanted.getBoundingClientRect().height > covered && topOf(wanted) < box.current!.clientHeight;
    const row = isInView ? wanted : [...box.current!.querySelectorAll("tbody tr")].find((one) => topOf(one) > covered - 1);
    if (!row) return void (held.current = undefined);
    const [last, top] = [held.current, topOf(row)];
    // A browser scrolls by whole pixels. Taking the place that comes of it for the wanted one would move the row a little each time.
    const isOnlyRounded = last?.row === row && Math.abs(top - last.top) < 1;
    held.current = { row, top: isOnlyRounded ? last.top : top, open: openRow() };
  };

  // After every change, because the open row can stand somewhere else then.
  useLayoutEffect(() => {
    if (!box.current) return;
    const widths = `${box.current.clientWidth} ${columnsWidth}`;
    const { row, top = 0, open: lastOpen } = held.current ?? {};
    const open = openRow();
    const isMoved = widths !== lastWidths.current && row?.isConnected;
    lastWidths.current = widths;
    if (!hadRows.current) {
      // The first rows: whoever comes for one of them is brought to it now, so nothing is held yet.
      hadRows.current = box.current.querySelector("[data-opens]") !== null;
      held.current = undefined;
      return;
    }
    if (isMoved) box.current.scrollTop += topOf(row) - top;
    // The columns follow the width in a second change. It still counts from the first place, so that nothing adds up, and the
    // row that was just closed is held until then.
    if (!isMoved || (open && open !== row && open !== lastOpen)) hold(open ?? row);
  });

  return {
    onPress: (target: Element) => hold(target.closest("tr, td") ?? held.current?.row),
    onScroll: () => hold(openRow() ?? held.current?.row),
    /** The rows are brought somewhere else on purpose. */
    letGo: () => void (held.current = undefined),
  };
}
