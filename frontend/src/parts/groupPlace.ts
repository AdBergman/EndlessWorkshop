/* Groups of rows stand under each other in a table. In a wide window its box scrolls, on a phone the page does, under its header. */

/** Not the place itself: a browser that goes back to "#era-2" would bring it to the top, wherever the reader was. */
export const headingId = (place: string) => `heading-${place}`;

/** The whole group, because its heading stays in view while its rows go by. */
export const groupAt = (place: string) => document.getElementById(headingId(place))?.closest("tbody");

/** What scrolls the rows, and where its upper edge is in the window. */
export function scrollerOf(group: HTMLElement) {
  const box = group.closest("table")?.parentElement;
  if (box && getComputedStyle(box).overflowY === "auto") {
    return { edge: box.getBoundingClientRect().top + box.clientTop, by: (top: number) => box.scrollBy?.({ top }), isAtStart: box.scrollTop === 0 };
  }
  return { edge: headerEdge(), by: (top: number) => window.scrollBy({ top }), isAtStart: false };
}

/** Brings a group such as "era-2" to the top. */
export function showGroup(place: string): void {
  const group = groupAt(place);
  if (!group) return;
  const { edge, by } = scrollerOf(group);
  by(group.getBoundingClientRect().top - edge);
}

/** Brings the first rows into view. */
export function showStart(box: HTMLElement): void {
  box.scrollTop = 0;
  const hidden = headerEdge() - box.getBoundingClientRect().top;
  if (hidden > 0) window.scrollBy({ top: -hidden });
}

/** The page's header stays in view above everything. */
const headerEdge = () => document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
