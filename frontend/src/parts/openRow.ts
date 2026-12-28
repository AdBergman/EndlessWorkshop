/** The row whose details are open. */
export const openRow = () => document.querySelector<HTMLElement>("tr[aria-current]");

/** Brings it into view together with the beginning of its details. A row that has them in view stays where it is. */
export function showOpenRow(): void {
  const row = openRow() ?? document.querySelector<HTMLElement>("[data-details]");
  if (!row) return;
  const { top, bottom } = row.getBoundingClientRect();
  const isInView = top >= parseFloat(getComputedStyle(row).scrollMarginTop) && bottom < (window.innerHeight * 2) / 3;
  if (!isInView) row.scrollIntoView?.({ block: "start" });
}
