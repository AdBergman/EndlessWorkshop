import { sourceInWords, sourcesOf } from "@/game/sources";
import type { Combat, Unit } from "@/game/unitTypes";

/* Values of a unit in words, the same in the table, the inspector and the comparison. */

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;

export const stepInWords = (step: number) => (step === 0 ? "Base" : `Specialization ${step}`);

/** "From the start", "Era 2", or what it depends on instead: "No fixed Era: Strength of Our Zeal, step 2". */
export function eraInWords(unit: Unit): string {
  if (unit.fromTheStart) return "From the start";
  if (unit.era) return `Era ${unit.era}`;
  const source = sourcesOf(unit).at(0);
  return source ? `No fixed Era: ${sourceInWords(source)}` : "No fixed Era";
}
