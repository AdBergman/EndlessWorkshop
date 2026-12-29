import { isOfUseToo, type Player } from "@/game/buildings/forPlayer";
import { oneOf } from "@/game/buildings/words";
import type { Adjacency, Building, District } from "@/game/cityTypes";
import type { MajorFaction, Ref } from "@/game/types";
import { canStandTogether, givesTo, type Given } from "./districtRules";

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
  gives: Pick<Given, "line" | "fromLevel">[];
}

/** What the game names with the same words is one column. */
const idOf = ({ beside }: Adjacency) => beside.map(({ name }) => name).join();

/** Districts first, because a player chooses where they stand. */
const inOrder = (one: Beside, other: Beside) =>
  Number(other.districts.length > 0) - Number(one.districts.length > 0) || one.name.localeCompare(other.name, "en");

/** @param districts all that can be built, and so all that can stand beside each other */
export function gridOf(districts: District[], faction?: MajorFaction) {
  const buildings = new Map(districts.map(({ building }) => [building.ref.key, building]));
  const player: Player = { faction, canHave: ({ key }) => buildings.has(key) };
  const linesOf = ({ adjacency }: District) => adjacency.filter((line) => isOfUseToo(line, player));
  const linesAt = (district: District, { id }: Beside) => linesOf(district).filter((line) => idOf(line) === id);

  /** @param to who gets it. What no faction has together with any of them is left out */
  const besideOf = (line: Adjacency, to: Building[]): Beside => {
    const parts = line.beside.map(({ name, districts: named, fromLevel }) => {
      const possible = named
        .filter(({ key }) => to.some((one) => buildings.has(key) && canStandTogether(one, buildings.get(key)!)))
        // The one that the word names comes first.
        .sort((a, b) => Number(b.name === name) - Number(a.name === name));
      return { names: named.length === 0 || fromLevel ? [name] : possible.map((one) => one.name), districts: possible };
    });
    return { id: idOf(line), name: oneOf.format(parts.flatMap(({ names }) => names)), districts: parts.flatMap((part) => part.districts) };
  };

  const lines = districts.flatMap((district) => linesOf(district).map((line) => ({ line, to: district.building })));
  const columns = [...new Map(lines.map(({ line }) => [idOf(line), line])).values()]
    .map((line) =>
      besideOf(
        line,
        lines.filter((one) => idOf(one.line) === idOf(line)).map(({ to }) => to),
      ),
    )
    .sort(inOrder);

  /** The row of one District and its column, for a screen that has no room for the grid. */
  const sidesOf = (district: District): Side[] => {
    const sides = columns
      .map((beside) => linesAt(district, beside))
      .filter((lines) => lines.length > 0)
      .map((gets): Side => ({ beside: besideOf(gets[0], [district.building]), gets, gives: [] }));
    for (const { to, line, fromLevel } of givesTo(district, districts, faction)) {
      const { ref } = to.building;
      const known = sides.find(({ beside }) => beside.districts.length === 1 && beside.districts[0].key === ref.key);
      if (known) known.gives.push({ line, fromLevel });
      else sides.push({ beside: { id: ref.key, name: ref.name, districts: [ref] }, gets: [], gives: [{ line, fromLevel }] });
    }
    // First what helps the District itself: that is what decides where it is built.
    return sides.sort((one, other) => Number(other.gets.length > 0) - Number(one.gets.length > 0) || inOrder(one.beside, other.beside));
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
