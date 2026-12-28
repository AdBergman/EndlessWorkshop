import type { Adjacency, Building, District } from "@/game/cityTypes";
import type { MajorFaction, Ref } from "@/game/types";
import type { Player } from "./cityList";
import { givesTo, isAlone, isOfUseToo } from "./districtRules";
import { oneOf } from "./words";

/* What Districts get from what stands beside them, all lines of the game in one grid. */

/** What can stand beside a District: "Works", "Lake, Coastal Water or Ocean". */
export interface Beside {
  id: string;
  name: string;
  /** Empty: it is no District, such as a River, or one of any kind. */
  districts: Ref[];
}

/** One neighbour of a District: what the District gets from it, and gives to it. */
export interface Side {
  beside: Beside;
  gets: Adjacency[];
  gives: Adjacency[];
}

/** What the game names with the same words is one column. */
const idOf = ({ beside }: Adjacency) => beside.map(({ name }) => name).join();

/** Districts first, because a player chooses where they stand. */
const inOrder = (one: Beside, other: Beside) =>
  Number(other.districts.length > 0) - Number(one.districts.length > 0) || one.name.localeCompare(other.name, "en");

/** @param districts all that can be built, and so all that can stand beside each other */
export function gridOf(districts: District[], faction?: MajorFaction) {
  const player: Player = { faction, canHave: ({ key }) => districts.some(({ building }) => building.ref.key === key) };
  const linesOf = ({ adjacency }: District) => adjacency.filter((line) => isOfUseToo(line, player));
  const linesAt = (district: District, { id }: Beside) => linesOf(district).filter((line) => idOf(line) === id);

  /** @param to one that an empire has once does not stand beside itself */
  const besideOf = (line: Adjacency, to?: Building): Beside => {
    const possible = line.beside.flatMap(({ name, districts: named }) =>
      named
        .filter((one) => player.canHave(one) && !(to && isAlone(to) && one.key === to.ref.key))
        // The one that the word names comes first.
        .sort((a, b) => Number(b.name === name) - Number(a.name === name)),
    );
    const others = line.beside.filter((one) => one.districts.length === 0);
    return { id: idOf(line), name: oneOf.format([...possible, ...others].map(({ name }) => name)), districts: possible };
  };

  const columns = [...new Map(districts.flatMap(linesOf).map((line) => [idOf(line), besideOf(line)])).values()].sort(inOrder);

  /** The row of one District and its column, for a screen that has no room for the grid. */
  const sidesOf = (district: District): Side[] => {
    const sides = columns
      .map((beside) => linesAt(district, beside))
      .filter((lines) => lines.length > 0)
      .map((gets): Side => ({ beside: besideOf(gets[0], district.building), gets, gives: [] }));
    for (const { to, line } of givesTo(district.building, districts)) {
      if (!isOfUseToo(line, player)) continue;
      const { ref } = to.building;
      const known = sides.find(({ beside }) => beside.districts.length === 1 && beside.districts[0].key === ref.key);
      if (known) known.gives.push(line);
      else sides.push({ beside: { id: ref.key, name: ref.name, districts: [ref] }, gets: [], gives: [line] });
    }
    return sides.sort((one, other) => inOrder(one.beside, other.beside));
  };

  return {
    /** Those that get or lose something. */
    rows: districts.filter((district) => linesOf(district).length > 0),
    columns,
    linesAt,
    sidesOf,
  };
}

export type Grid = ReturnType<typeof gridOf>;
