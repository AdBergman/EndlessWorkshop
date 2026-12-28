import type { Combat } from "./unitTypes";

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;
