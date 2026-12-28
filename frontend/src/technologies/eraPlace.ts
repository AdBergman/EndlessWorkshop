import { erasToChoose, placeOfEra } from "@/game/eras";
import { distanceOf, groupAt } from "@/parts/groupPlace";

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const groups = Array.from({ length: erasToChoose }, (_, index) => groupAt(placeOfEra(index + 1))).filter((one) => !!one);
  const passed = window.scrollY > 0 ? groups.filter((group) => distanceOf(group) < 1) : [];
  return passed.length > 0 ? `#${placeOfEra(passed.length)}` : "";
}
