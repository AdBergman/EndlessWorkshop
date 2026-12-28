import type { Building } from "@/game/cityTypes";
import type { Cost, MajorFaction, Ref } from "@/game/types";
import { eraOf } from "./cityList";

type Limit = NonNullable<Building["limit"]>;

/** Under a name in the table. One in each City is what a reader expects of an improvement. */
const shortLimits: Record<Limit, string | undefined> = {
  onePerCity: undefined,
  onePerEmpire: "One per Empire",
  onePerSettlement: "One per City or camp",
  onePerTerritory: "One per Territory",
  onePerWorld: "One in the world",
};

const limits: Record<Limit, string> = {
  onePerCity: "one in each City",
  onePerEmpire: "one in the whole empire",
  onePerSettlement: "one in each City or camp",
  onePerTerritory: "one in each Territory",
  onePerWorld: "one in the whole world",
};

export const shortLimitOf = ({ limit }: Building) => limit && shortLimits[limit];

/** "Era 2 · one in each City". */
export function whenAndHowMany(building: Building, faction?: MajorFaction): string {
  const era = eraOf(building, faction);
  // A City has room for only so many Districts.
  return `${era ? `Era ${era}` : "No fixed Era"} · ${building.limit ? limits[building.limit] : "no limit of its own"}`;
}

const and = new Intl.ListFormat("en-GB");
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });

export const allOf = (names: string[]) => and.format(names);
/** "no Bridge, Foundation or Haven". */
export const noneOf = (names: string[]) => `no ${or.format(names)}`;
export const ofFactions = (factions: Ref[]) => `for the ${and.format(factions.map((faction) => faction.name))}`;

/** "4 Districts", "1 Matriarch's Eye". */
export const needInWords = ({ amount, of }: { amount: number; of?: Ref }) =>
  `${amount} ${of?.name ?? (amount === 1 ? "District" : "Districts")}`;

/** What the first one costs. A price of its own is just that; one worked out from what stands in the City is the lowest. */
export const firstPrice = ({ amount, grows }: Cost) => ({
  price: amount ?? grows?.from,
  from: amount === undefined && grows !== undefined && grows.by.length > 0 ? "from " : "",
});

/** "from 60 Industry", "30 Corpses", "Influence, by a rule". */
export function firstPriceInWords(cost: Cost): string {
  const { price, from } = firstPrice(cost);
  return price === undefined ? `${cost.currency.name}, by a rule` : `${from}${price.toLocaleString("en")}\u00a0${cost.currency.name}`;
}
