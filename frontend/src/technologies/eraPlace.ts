import { erasToChoose, placeOfEra } from "@/game/eras";
import { distanceOf, groupAt } from "@/parts/groupPlace";

const places = Array.from({ length: erasToChoose }, (_, index) => placeOfEra(index + 1));

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const passed = places.findLast((place) => {
    const group = groupAt(place);
    return group && distanceOf(group) < 1;
  });
  return window.scrollY > 0 && passed ? `#${passed}` : "";
}

/** Where an Era begins in the table of a plan. Not the place on Research: there the rows are those of the Era itself. */
export const placeInPlan = (era: number) => `plan-era-${era}`;
