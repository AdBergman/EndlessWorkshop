import type { Combat } from "./unitTypes";

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;

/** How often a unit has specialized. */
export const stepInWords = (step: number) => (step === 0 ? "Base" : `Specialization ${step}`);
