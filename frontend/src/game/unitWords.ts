import type { Combat } from "./unitTypes";

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;

/** "20%", and 0 where the chance is known to be none. */
export const critical = ({ criticalChance }: Combat) => (criticalChance === 0 ? "0" : `${Number((criticalChance * 100).toFixed(1))}%`);

/** In a cell without room for more. Under the table stands what it means. */
export const unknown = "?";

/** How often a unit has specialized. */
export const stepInWords = (step: number) => (step === 0 ? "Base" : `Specialization ${step}`);
