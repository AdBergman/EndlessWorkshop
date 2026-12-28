import type { EffectLine } from "./types";

/** Of the lines that only a tooltip has: those that the rules of the game rule out. */
export const ruledOut = (never: EffectLine[] = []) => never.filter((line) => !line.noSuchEffect);

/** Of the same lines: those that nothing in the data of the thing does. */
export const promisedInVain = (never: EffectLine[] = []) => never.filter((line) => line.noSuchEffect);
