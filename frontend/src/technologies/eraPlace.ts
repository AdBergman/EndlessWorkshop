import { erasToChoose, placeOfEra } from "@/game/eras";

/* The Eras stand under each other. In a wide window the table scrolls, on a phone the page does, under its header. */

/** The whole row: on a phone the heading in it is a little lower. */
const headingOf = (place: string) => document.getElementById(place)?.closest("tr");

/** What scrolls the headings, and where its upper edge is in the window. */
function scrollerOf(heading: HTMLElement) {
  const box = heading.closest("table")?.parentElement;
  if (box && getComputedStyle(box).overflowY === "auto") {
    return { edge: box.getBoundingClientRect().top + box.clientTop, by: (top: number) => box.scrollBy?.({ top }), isAtStart: box.scrollTop === 0 };
  }
  const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  return { edge: header, by: (top: number) => window.scrollBy({ top }), isAtStart: false };
}

/** Brings a place such as "era-2" to the top. */
export function showPlace(place: string): void {
  const heading = headingOf(place);
  if (!heading) return;
  const { edge, by } = scrollerOf(heading);
  by(heading.getBoundingClientRect().top - edge);
}

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const headings = Array.from({ length: erasToChoose }, (_, index) => headingOf(placeOfEra(index + 1))).filter((one) => !!one);
  const { edge = 0, isAtStart = true } = headings.length > 0 ? scrollerOf(headings[0]) : {};
  const passed = isAtStart ? [] : headings.filter((heading) => heading.getBoundingClientRect().top <= edge + 1);
  return passed.length > 0 ? `#${placeOfEra(passed.length)}` : "";
}
