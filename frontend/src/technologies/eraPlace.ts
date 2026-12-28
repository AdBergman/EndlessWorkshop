import { erasToChoose, placeOfEra } from "@/game/eras";
import { groupAt, scrollerOf } from "@/parts/groupPlace";

/** The Era that is at the top now, as a place of the address. Empty while the beginning of the list is in view. */
export function placeOnTop(): string {
  const groups = Array.from({ length: erasToChoose }, (_, index) => groupAt(placeOfEra(index + 1))).filter((one) => !!one);
  const { edge = 0, isAtStart = true } = groups.length > 0 ? scrollerOf(groups[0]) : {};
  const passed = isAtStart ? [] : groups.filter((group) => group.getBoundingClientRect().top <= edge + 1);
  return passed.length > 0 ? `#${placeOfEra(passed.length)}` : "";
}
