import { erasToChoose, placeOfEra } from "@/game/eras";

/* The Eras stand under each other. In a wide window the table scrolls, on a phone the page does, under its header. */

/** The whole group, because its heading stays in view while its rows go by. */
const groupOf = (place: string) => document.getElementById(place)?.closest("tbody");

/** What scrolls the groups, and where its upper edge is in the window. */
function scrollerOf(group: HTMLElement) {
  const box = group.closest("table")?.parentElement;
  if (box && getComputedStyle(box).overflowY === "auto") {
    return { edge: box.getBoundingClientRect().top + box.clientTop, by: (top: number) => box.scrollBy?.({ top }), isAtStart: box.scrollTop === 0 };
  }
  const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  return { edge: header, by: (top: number) => window.scrollBy({ top }), isAtStart: false };
}

/** Brings a place such as "era-2" to the top. */
export function showPlace(place: string): void {
  const group = groupOf(place);
  if (!group) return;
  const { edge, by } = scrollerOf(group);
  by(group.getBoundingClientRect().top - edge);
}

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const groups = Array.from({ length: erasToChoose }, (_, index) => groupOf(placeOfEra(index + 1))).filter((one) => !!one);
  const { edge = 0, isAtStart = true } = groups.length > 0 ? scrollerOf(groups[0]) : {};
  const passed = isAtStart ? [] : groups.filter((group) => group.getBoundingClientRect().top <= edge + 1);
  return passed.length > 0 ? `#${placeOfEra(passed.length)}` : "";
}
