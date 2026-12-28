import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import type { Cost, MajorFaction, Ref } from "@/game/types";
import { eraOf, erasOf, type Dated } from "./cityList";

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

export const eraInWords = (era?: number) => (era ? `Era ${era}` : "No fixed Era");

/** "Era 2 · Era 1 for the Kin of Sheredyn · one in each City". */
export function whenAndHowMany(dated: Dated, faction?: MajorFaction): string {
  const { limit } = dated.building;
  // A City has room for only so many Districts.
  return [eraInWords(eraOf(dated, faction)), ...otherErasInWords(dated.building, faction), limit ? limits[limit] : "no limit of its own"].join(" · ");
}

const and = new Intl.ListFormat("en-GB");
export const oneOf = new Intl.ListFormat("en-GB", { type: "disjunction" });

export const allOf = (names: string[]) => and.format(names);
/** "no Bridge, Foundation or Haven". */
export const noneOf = (names: string[]) => `no ${oneOf.format(names)}`;
export const ofFactions = (factions: Ref[]) => `for the ${and.format(factions.map((faction) => faction.name))}`;

/** Of a chosen faction, or of all of them: who cannot have a building, nor a version of it. Of what a single one has, the row says that. */
export function notForInWords(building: Building, versions: Building[], factions: MajorFaction[], faction?: MajorFaction): string | undefined {
  const without = (faction ? [faction] : building.onlyFor.length > 1 ? factions : []).filter(
    (one) => ![building, ...versions].some((version) => isFor(version, one)),
  );
  return without.length > 0 ? `Not for ${without.map((one) => one.name).join(", ")}` : undefined;
}

/** "Era 1 for the Kin of Sheredyn": who can have it in another Era than most. A chosen faction sees its own Era. */
export const otherErasInWords = (building: Building, faction?: MajorFaction): string[] =>
  faction ? [] : erasOf(building).slice(1).map(({ era, factions }) => `Era ${era} ${ofFactions(factions)}`);

/** In place of the ways to unlock it, when there is none: it needs none, or a faction cannot have it. */
export const noWayInWords = (building: Building, faction: MajorFaction | undefined, fromTheStart: string): string =>
  building.sources.length === 0 && isFor(building, faction) ? fromTheStart : `Not for the ${faction?.name}`;

/** "4 Districts", "1 Matriarch's Eye". */
export const needInWords = ({ amount, of }: { amount: number; of?: Ref }) =>
  `${amount} ${of?.name ?? (amount === 1 ? "District" : "Districts")}`;

/** For what a District gives only at a higher level. */
export const fromLevelInWords = (level?: number) => (level ? ` from level ${level}` : "");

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

/** The market has only one price in the answer, and it is in Dust: "37.5 Dust". */
export const priceInDust = (price: number) => `${price.toLocaleString("en")}\u00a0${nameOfYield("dust")}`;

/** The same for every resource. Undefined when the file does not say it. */
export const tradingInWords = ({ buying, selling }: CitiesAnswer["resourceRules"]): string | undefined =>
  buying && selling
    ? `You pay ${buying} times the Marketplace's price, and get ${selling === 0.5 ? "half of it" : `${selling} times as much`} when you sell.`
    : undefined;

/** What a Resource Booster costs. Undefined when the file does not say it. */
export const boosterInWords = ({ booster, boosterFollowsSpeed }: CitiesAnswer["resourceRules"]): string | undefined =>
  booster ? `${booster}${boosterFollowsSpeed ? " Its price changes with the game speed." : ""}` : undefined;
