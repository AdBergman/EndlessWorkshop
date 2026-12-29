import { sourceInWords, sourcesOf } from "@/game/sources";
import type { Unit } from "@/game/unitTypes";
import { stepInWords } from "@/game/unitWords";

/* Values of a unit in words, the same in the details and the comparison. */

/** "From the start", "Era 2", or what it depends on instead: "No fixed Era: Strength of Our Zeal, step 2". */
export function eraInWords(unit: Unit): string {
  if (unit.fromTheStart) return "From the start";
  if (unit.era) return `Era ${unit.era}`;
  const source = sourcesOf(unit).at(0);
  return source ? `No fixed Era: ${sourceInWords(source)}` : "No fixed Era";
}

/** "Specialization 2, Era 5", "Base, from the start". */
export function stepAndEra(unit: Unit): string {
  const era = eraInWords(unit);
  return `${stepInWords(unit.tier)}, ${unit.era && !unit.fromTheStart ? era : era[0].toLowerCase() + era.slice(1)}`;
}
