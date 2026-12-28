/* Groups of rows stand under each other in a table. The page scrolls, and the head of the table stays in view above the rows. */

/** Not the place itself: a browser that goes back to "#era-2" would bring it to the top, wherever the reader was. */
export const headingId = (place: string) => `heading-${place}`;

/** The whole group, because its heading stays in view while its rows go by. */
export const groupAt = (place: string) => document.getElementById(headingId(place))?.closest("tbody");

/** How far a group is under the head of its table when that is at the top of the window. Below 1: it is there, or has gone by. */
export const distanceOf = (group: HTMLElement) => group.getBoundingClientRect().top - headHeight(group);

const headHeight = (group: HTMLElement) => {
  const head = group.closest("table")?.tHead;
  return head && !head.classList.contains("heard") ? head.offsetHeight : 0;
};

/** Brings a group such as "era-2" to the top. */
export function showGroup(place: string): void {
  const group = groupAt(place);
  if (group) window.scrollBy({ top: distanceOf(group) });
}

/** Brings the first rows into view. */
export function showStart(table: HTMLElement): void {
  const { top } = table.getBoundingClientRect();
  if (top < 0) window.scrollBy({ top });
}
