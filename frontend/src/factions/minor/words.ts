import type { FactionAction, OtherMeal, Population, Step, WinningOver } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { allOf, numberInWords } from "@/game/words";
import { mealOf } from "../words";

/** "the Necrophage and the Severed Claws". */
export const theFactions = (factions: Ref[]) => allOf(factions.map(({ name }) => `the ${name}`));

export const isAmong = (factions: Ref[], { key }: Ref) => factions.some((one) => one.key === key);

/** How many of a people this step asks for. Some factions need fewer. */
export const neededFor = ({ at, exceptions }: Step, faction?: { key: string }) =>
  exceptions.find(({ factions }) => factions.some(({ key }) => key === faction?.key))?.at ?? at;

/**
 * What one of them needs: "eats 4 Food each turn", "costs 4 Dust each turn", "eats nothing" or "turns into Corpses". Undefined: not known.
 *
 * @param other what is so for the faction of the reader
 */
export function needsInWords(people: Population, other?: OtherMeal): string | undefined {
  if (other?.into) return `turns into ${other.into.name}`;
  if (other && !other.paidIn) return "eats nothing";
  if (!people.eats) return undefined;
  return other?.paidIn ? `costs ${people.eats.amount} ${other.paidIn.name} each turn` : `eats ${mealOf(people)}`;
}

/** Says that this is not so for everybody: " with the Severed Claws (Sterile)". */
export const withWhom = (other?: OtherMeal) => (other ? ` with the ${other.faction.name}${other.by ? ` (${other.by.name})` : ""}` : "");

/** For a reader who has not said which faction he plays. */
export function otherMealsInWords(meals: OtherMeal[]): string | undefined {
  if (meals.length === 0) return undefined;
  const words = meals.map(({ faction, paidIn, into }) => {
    const what = into ? `turns into ${into.name}` : paidIn ? `costs as much ${paidIn.name} instead` : "eats nothing";
    return `with the ${faction.name} each ${what}`;
  });
  return `Not every faction feeds them: ${allOf(words)}.`;
}

/** What a faction has to wait for: "You have no Protectorate Slot before Era 3, unless you win the Deed Bringer of Peace." */
export function noSlotYet(slots: WinningOver["protectorateSlots"], faction: Ref): string | undefined {
  const mine = slots.filter(({ onlyFor }) => onlyFor.length === 0 || isAmong(onlyFor, faction));
  const deeds = mine.flatMap(({ by }) => (by?.kind === "deed" ? by : []));
  const others = mine.filter(({ by }) => by?.kind !== "deed");
  // Nobody knows when a slot without an Era comes.
  if (others.some(({ fromTheStart, era }) => fromTheStart || era === undefined)) return undefined;
  const first = Math.min(...others.map(({ era = 0 }) => era));
  const unless = deeds.length > 0 ? `, unless you win the Deed ${deeds.map(({ name }) => name).join(" or ")}` : "";
  return `You have no Protectorate Slot${others.length > 0 ? ` before Era\u00a0${first}` : ""}${unless}.`;
}

/** "not for the Aspects", "only for the Last Lords", or nothing where all of them have it. An empty list means all of them. */
export function whoHasIt(onlyFor: Ref[], all: Ref[]): string | undefined {
  const have = all.filter((one) => onlyFor.length === 0 || isAmong(onlyFor, one));
  const others = all.filter((one) => !isAmong(have, one));
  if (others.length === 0) return undefined;
  return others.length < have.length ? `not for ${theFactions(others)}` : `only for ${theFactions(have)}`;
}

/**
 * A price that rises with the Eras and with what was paid for before: "150 Dust in Era 1, 50 more in each later Era, 50 more for each Village
 * bribed before", or "The first is free, then 100 Influence, 200, 300 …".
 *
 * @param before what else it rises with, for a sentence. Any other rule stands as the game has it
 */
export function risingPrice({ amount, currency, rises }: Pick<FactionAction["costs"][number], "amount" | "currency" | "rises">, before?: string): string {
  const eras = rises?.by.filter(({ perEra }) => perEra) ?? [];
  const others = rises?.by.filter(({ perEra }) => !perEra) ?? [];
  if (!rises || eras.length > 1 || others.length > (before ? 1 : 0)) return `${numberInWords(amount)} ${currency.name}`;
  const [era, other] = [eras.at(0), others.at(0)];
  const first = rises.base + (era?.amount ?? 0);
  if (first === 0 && other) {
    const [second, ...later] = [1, 2, 3].map((times) => numberInWords(other.amount * times));
    return `The first is free, then ${second} ${currency.name}, ${later.join(", ")} …`;
  }
  return [
    `${numberInWords(first)} ${currency.name}${era ? " in Era\u00a01" : ""}`,
    era && `${numberInWords(era.amount)} more in each later Era`,
    other && `${numberInWords(other.amount)} more for each ${before}`,
  ]
    .filter(Boolean)
    .join(", ");
}
