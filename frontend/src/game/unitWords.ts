import type { Combat } from "./unitTypes";

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;

/** "+10", "−5". */
export const signed = (amount: number) => `${amount < 0 ? "−" : "+"}${Math.abs(amount)}`;

/** How often a unit has specialized. */
export const stepInWords = (step: number) => (step === 0 ? "Base" : `Specialization ${step}`);
