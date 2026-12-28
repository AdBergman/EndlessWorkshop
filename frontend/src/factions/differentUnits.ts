import type { UnitRow } from "@/game/factionTypes";

export interface DifferentUnit {
  name: string;
  /** Only what differs: "115 Health, you recruit it" and "150 Health, from the Larva". */
  here: string;
  there: string;
}

const when = ({ fromTheStart, era }: UnitRow) => (fromTheStart ? 0 : (era ?? Infinity));
const whenInWords = ({ fromTheStart, era }: UnitRow) => (fromTheStart ? "from the start" : era ? `Era\u00a0${era}` : "no fixed Era");
const originInWords = ({ evolvesFrom }: UnitRow) => (evolvesFrom ? `from the ${evolvesFrom.name}` : "you recruit it");
const healthInWords = ({ health }: UnitRow) => (health === null ? "Health not known" : `${health} Health`);

/** The units of a faction against those of the faction that it is a version of. The same unit has the same name in both. */
export function differentUnits(here: UnitRow[], there: UnitRow[]) {
  const nameOf = ({ ref }: UnitRow) => ref.name;
  const missingIn = (some: UnitRow[], all: UnitRow[]) => all.map(nameOf).filter((name) => !some.some((unit) => nameOf(unit) === name));
  const pairs = here.flatMap((unit) => {
    const other = there.find((one) => nameOf(one) === nameOf(unit));
    return other ? { unit, other } : [];
  });
  const count = (is: (unit: UnitRow, other: UnitRow) => boolean) => pairs.filter(({ unit, other }) => is(unit, other)).length;
  const known = (is: (health: number, other: number) => boolean) => (unit: UnitRow, other: UnitRow) =>
    unit.health !== null && other.health !== null && is(unit.health, other.health);

  const units = pairs.flatMap(({ unit, other }): DifferentUnit | [] => {
    const words = [healthInWords, whenInWords, originInWords].filter((inWords) => inWords(unit) !== inWords(other));
    if (words.length === 0) return [];
    const inWords = (one: UnitRow) => words.map((words) => words(one)).join(", ");
    return { name: nameOf(unit), here: inWords(unit), there: inWords(other) };
  });
  const parts = [
    [count(known((health, other) => health < other)), "has less Health", "have less Health"],
    [count(known((health, other) => health > other)), "has more", "have more"],
    [count((unit, other) => when(unit) > when(other)), "comes later", "come later"],
    [count((unit, other) => when(unit) < when(other)), "comes earlier", "come earlier"],
    [count((unit, other) => originInWords(unit) !== originInWords(other)), "comes about in another way", "come about in another way"],
  ] as const;
  return {
    units,
    /** "10 have less Health, 3 have more, 1 comes later". */
    sentence: parts.flatMap(([amount, one, many]) => (amount > 0 ? `${amount} ${amount === 1 ? one : many}` : [])).join(", "),
    onlyHere: missingIn(there, here),
    onlyThere: missingIn(here, there),
  };
}
