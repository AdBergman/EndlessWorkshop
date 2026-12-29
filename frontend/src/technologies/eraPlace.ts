import { erasToChoose, placeOfEra } from "@/game/eras";
import { distanceOf, groupAt, headingId, showGroup } from "@/parts/groupPlace";

const places = Array.from({ length: erasToChoose }, (_, index) => placeOfEra(index + 1));

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const passed = places.findLast((place) => {
    const group = groupAt(place);
    return group && distanceOf(group) < 1;
  });
  return window.scrollY > 0 && passed ? `#${passed}` : "";
}

/** Brings the keyboard to an Era, and the page too where the address leads there already: it goes to a new place by itself. */
export function arriveAt(place: string, placeOfAddress: string): void {
  // The table goes to a new place after the browser has kept the old one for the way back.
  if (`#${place}` === placeOfAddress) showGroup(place);
  document.getElementById(headingId(place))?.focus({ preventScroll: true });
}

/** Where an Era begins in the table of a plan. Not the place on Research: there the rows are those of the Era itself. */
export const placeInPlan = (era: number) => `plan-era-${era}`;
