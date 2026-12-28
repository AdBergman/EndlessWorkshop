import { limitInWords, oneOf } from "@/game/buildings/words";
import type { Building, CitiesAnswer } from "@/game/cityTypes";
import { nameOfYield } from "@/game/helpsWith";
import { forWhom, theFactions } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import type { MajorFaction, Ref } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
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

export const shortLimitOf = ({ limit }: Building) => limit && shortLimits[limit];

export const eraInWords = (era?: number) => (era ? `Era ${era}` : "No fixed Era");

/** "Era 2 · Era 1 for the Kin of Sheredyn · one in each City". */
export function whenAndHowMany(dated: Dated, faction?: MajorFaction): string {
  const { building } = dated;
  return [eraInWords(eraOf(dated, faction)), ...otherErasInWords(building, faction), limitInWords(building)].join(" · ");
}

const and = new Intl.ListFormat("en-GB");

export const allOf = (names: string[]) => and.format(names);
/** "no Bridge, Foundation or Haven". */
export const noneOf = (names: string[]) => `no ${oneOf.format(names)}`;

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
  buying && selling
    ? `You pay ${buying} times the Marketplace's price, and get ${selling === 0.5 ? "half of it" : `${selling} times as much`} when you sell.`
    : undefined;

/** What a Resource Booster costs. Undefined when the file does not say it. */
export const boosterInWords = ({ booster, boosterFollowsSpeed }: CitiesAnswer["resourceRules"]): string | undefined =>
  booster ? `${booster}${boosterFollowsSpeed ? " Its price changes with the game speed." : ""}` : undefined;
