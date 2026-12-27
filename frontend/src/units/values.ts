import type { Combat, Cost, Unit } from "@/game/types";
import { firstPrice } from "./unitList";

/* Values of a unit in words, the same in the table, the inspector and the comparison. */

export const damage = (combat: Combat) => `${combat.damageMin}–${combat.damageMax}`;

export const criticalChance = (combat: Combat) => `${Number((combat.criticalChance * 100).toFixed(1))}%`;

/** Nothing for a unit that does not come with an Era: how to get it says the rest. */
export const available = (unit: Unit) => (unit.fromTheStart ? "From the start" : unit.era && `Era ${unit.era}`);

export const priceInWords = (costs: Cost[]) =>
  costs.map((cost) => `${cost.amount.toLocaleString("en")} ${cost.currency.name}`).join(" · ");

export const firstPriceInWords = (unit: Unit) => priceInWords(firstPrice(unit));
