import { limitInWords } from "@/game/buildings/words";
import type { Building, CitiesAnswer, MarketPrice } from "@/game/cityTypes";
import { nameOfYield } from "@/game/helpsWith";
import { forWhom, theFactions } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import type { MajorFaction, Ref } from "@/game/types";
import { turns } from "@/game/words";
import { capitalized } from "@/parts/capitalized";
import { erasOf } from "./cityList";

/** "One per City". Undefined: as many as the player likes. */
export const limitSaid = (building: Building) => building.limit && capitalized(limitInWords(building)!);

/** Over what the traits of a faction change. */
export const traitsOfInWords = ({ name }: Named) => `Traits of the ${name}`;

export const eraInWords = (era?: number) => (era ? `Era ${era}` : "No fixed Era");

const and = new Intl.ListFormat("en-GB");

export const allOf = (names: string[]) => and.format(names);
/** Which Districts a price counts: "the Districts of the same City, except Bridge and Haven". */
export const countedInWords = (notInPrices: CitiesAnswer["notInPrices"]) =>
  `the Districts of the same City${notInPrices.length > 0 ? `, except ${allOf(notInPrices.map(({ name }) => name))}` : ""}`;

/** Of a chosen faction, or of all of them: who cannot have a building, nor a version of it. Of what a single one has, the row says that. */
export function notForInWords(building: Building, versions: Building[], factions: MajorFaction[], faction?: MajorFaction): string | undefined {
  const canHave = (one: MajorFaction) => [building, ...versions].some((version) => isFor(version, one));
  if (faction) return canHave(faction) ? undefined : `Not for ${theFactions([faction])}`;
  if (building.onlyFor.length < 2 || factions.every(canHave)) return undefined;
  return capitalized(forWhom(factions.filter(canHave), factions));
}

/** "Era 1 for the Kin of Sheredyn": who can have it in another Era than most. A chosen faction sees its own Era. */
export const otherErasInWords = (building: Building, faction?: MajorFaction): string[] =>
  faction ? [] : erasOf(building).slice(1).map(({ era, factions }) => `Era ${era} for ${theFactions(factions)}`);

/** There is no way to unlock it, because it needs none. Without a way for a faction that cannot have it, its name says that already. */
export const isFromTheStart = (building: Building, faction: MajorFaction | undefined): boolean =>
  building.sources.length === 0 && isFor(building, faction);

/** "4 Districts", "1 Matriarch's Eye". */
export const needInWords = ({ amount, of }: { amount: number; of?: Ref }) =>
  `${amount} ${of?.name ?? (amount === 1 ? "District" : "Districts")}`;

/** For what a District gives only at a higher level. */
export const fromLevelInWords = (level?: number) => (level ? ` from level ${level}` : "");

/** The market has only one price in the answer, and it is in Dust: "37.5 Dust". */
export const priceInDust = (price: number) => `${price.toLocaleString("en")}\u00a0${nameOfYield("dust")}`;

/** The same for every resource. Undefined when the file does not say it. */
export const tradingInWords = ({ buying, selling }: CitiesAnswer["resourceRules"]): string | undefined =>
  buying && selling ? `You buy at ${buying} times the Marketplace's price and sell at ${selling === 0.5 ? "half of it" : `${selling} times`}.` : undefined;

/** How the price on the market moves. */
export const marketInWords = ({ least, forEachBought, turns: within }: MarketPrice): string =>
  `Falls as the stock grows, but not below ${least} Dust. Each one bought in the last ${turns(within)} adds ${forEachBought} Dust.`;

/** What a Resource Booster costs and how long it lasts. Undefined when the file does not say it. */
export function boosterInWords({ booster }: CitiesAnswer["resourceRules"]): string | undefined {
  if (!booster) return undefined;
  const { forEachCity, leastCities, forEachOtherTerritory, turns: lasts, followsSpeed } = booster;
  return [
    `A Resource Booster costs ${forEachCity} of its resource per City (at least ${forEachCity * leastCities}), and`,
    `${forEachOtherTerritory} more per Territory beyond one per City. It lasts ${turns(lasts)}.`,
    ...(followsSpeed ? ["The game speed changes the price, not the duration."] : []),
  ].join(" ");
}
