import type { FactionAction, Step } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { allOf, numberInWords } from "../words";

/** "the Necrophage and the Severed Claws". */
export const theFactions = (factions: Ref[]) => allOf(factions.map(({ name }) => `the ${name}`));

export const isAmong = (factions: Ref[], { key }: Ref) => factions.some((one) => one.key === key);

/** How many of a people this step asks for. Some factions need fewer. */
export const neededFor = ({ at, exceptions }: Step, faction?: { key: string }) =>
  exceptions.find(({ factions }) => factions.some(({ key }) => key === faction?.key))?.at ?? at;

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
