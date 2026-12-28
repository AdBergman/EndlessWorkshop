import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { firstPriceInWords } from "@/game/price";
import { allOf } from "@/game/words";

/* The buildings that technologies open. A technology has only their names. */

/** Nothing for a unit, and while the buildings are not there. */
export function findBuilding(key: string | undefined, cities: CitiesAnswer | undefined) {
  const district = cities?.districts.find(({ building }) => building.ref.key === key);
  return { district, building: district?.building ?? cities?.improvements.find(({ ref }) => ref.key === key) };
}

/** What the first one costs: "from 60 Industry", "315 Industry and 10 Glassteel". */
export const priceOf = ({ costs }: Building) => allOf(costs.map(firstPriceInWords)) || "no price";
