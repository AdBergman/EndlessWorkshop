import type { Both, UnitDifference } from "@/game/factionTypes";
import type { Ref } from "@/game/types";
import { allOf } from "@/game/words";

/** The other values, in the words of the page of the units. */
const values: [keyof UnitDifference, string][] = [
  ["costs", "price"], ["step", "step"], ["defense", "Defense"], ["damage", "Damage"], ["criticalChance", "Critical"], ["movement", "Movement"],
  ["range", "Range"], ["upkeep", "Upkeep"], ["origin", "origin"], ["abilities", "ability"], ["unitClass", "class"],
];

const when = ({ fromTheStart, era = Infinity }: { fromTheStart: boolean; era?: number }) => (fromTheStart ? 0 : era);

/** "10 have less Health, 3 more, 1 comes later; also another price (15), step (15) and Defense (14)". */
export function differencesInWords(units: UnitDifference[]): string {
  const count = (is: (unit: UnitDifference) => unknown) => units.filter(is).length;
  const healthIs = (is: (here: number, there: number) => boolean) => ({ health }: UnitDifference) =>
    health && health.here !== null && health.there !== null && is(health.here, health.there);
  const comesIs = (is: (here: number, there: number) => boolean) => ({ comes }: UnitDifference) => comes && is(when(comes.here), when(comes.there));
  const less = count(healthIs((here, there) => here < there));
  const parts = [
    [less, "has less Health", "have less Health"],
    [count(healthIs((here, there) => here > there)), ...(less > 0 ? ["more", "more"] : ["has more Health", "have more Health"])],
    [count(({ health }) => health && (health.here === null || health.there === null)), "has a Health that is not known", "have a Health that is not known"],
    [count(comesIs((here, there) => here > there)), "comes later", "come later"],
    [count(comesIs((here, there) => here < there)), "comes earlier", "come earlier"],
  ] as [number, string, string][];
  const first = parts.flatMap(([amount, one, many]) => (amount > 0 ? `${amount} ${amount === 1 ? one : many}` : [])).join(", ");
  const others = values
    .map(([value, name]) => ({ name, amount: count((unit) => unit[value]) }))
    .filter(({ amount }) => amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .map(({ name, amount }) => `${name} (${amount})`);
  return [first, others.length > 0 && `${first ? "also " : ""}another ${allOf(others)}`].filter(Boolean).join("; ");
}

const known = <Value>(value: Value | null, inWords: (value: Value) => string, name: string) => (value === null ? `${name} not known` : inWords(value));

/** The numbers and the class on one side, only those that differ: "300 Health", "Specialization 2". */
export function numbersInWords(unit: UnitDifference, side: keyof Both<unknown>): string[] {
  const { unitClass, step, health, damage, defense, criticalChance, movement, range, upkeep } = unit;
  return [
    unitClass && unitClass[side].name,
    step && (step[side] === 0 ? "Base" : `Specialization ${step[side]}`),
    health && known(health[side], (amount) => `${amount} Health`, "Health"),
    damage && known(damage[side], ({ min, max }) => `${min}–${max} Damage`, "Damage"),
    defense && known(defense[side], (amount) => `${amount} Defense`, "Defense"),
    criticalChance && known(criticalChance[side], (chance) => `${Number((chance * 100).toFixed(1))}% Critical`, "Critical"),
    movement && known(movement[side], (amount) => `Movement ${amount}`, "Movement"),
    range && `Range ${range[side]}`,
    upkeep && known(upkeep[side], (amount) => `Upkeep ${amount}`, "Upkeep"),
  ].filter((words) => words !== undefined);
}

export const namesOf = (things: Ref[]) => allOf(things.map(({ name }) => name));
