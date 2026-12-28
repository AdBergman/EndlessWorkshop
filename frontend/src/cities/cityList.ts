import type { Building, District, Resource } from "@/game/cityTypes";
import { erasToChoose, placeOfEra } from "@/game/eras";
import { helpOf, nameOfYield } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { search, type Searchable, type SearchResult } from "@/game/sentences";
import type { EffectLine, MajorFaction, Ref, Source, YieldKind } from "@/game/types";

/* What stands in the lists of this page, and in which order. */

/** A row. */
export interface Entry {
  building: Building;
  /** What single factions have in its place: the same name, a few other lines. */
  versions: Building[];
  /** What only a District has. */
  district?: District;
}

export interface Filters {
  q: string;
  faction?: MajorFaction;
  /** What can be had by then. */
  era?: number;
  helps?: YieldKind;
}

/** For whom the lines are read. Without a faction every line counts. */
export interface Player {
  faction?: MajorFaction;
  canHave: (district: Ref) => boolean;
}

/** A faction gets nothing from a line that needs Districts it cannot have, or that gives only what it has no use for. */
export function isOfUse({ faction, canHave }: Player, districts: Ref[], kinds: YieldKind[]): boolean {
  const isWasted = kinds.length > 0 && kinds.every((kind) => faction?.noUseFor.includes(kind));
  return !isWasted && (districts.length === 0 || districts.some(canHave));
}

/** The first Era for a faction. Undefined: it does not come with an Era. */
export function eraOf({ era, eraByFaction, sources }: Building, faction?: Named): number | undefined {
  const own = eraByFaction.find((one) => one.faction.key === faction?.key)?.era;
  // What needs nothing is there from the start.
  return own ?? era ?? (sources.length === 0 ? 1 : undefined);
}

/** The ways that are open for a faction. Whom each is for is left out where it says no more than the building does. */
export function sourcesFor({ sources, onlyFor }: Building, faction?: MajorFaction): Source[] {
  const isForAllOfThem = (source: Source) => onlyFor.length > 0 && onlyFor.every((one) => isFor(source, one));
  return sources
    .filter((source) => isFor(source, faction))
    .map((source) => (faction || isForAllOfThem(source) ? { ...source, onlyFor: [] } : source));
}

const needsPopulation = ({ sources }: Building) => sources.some((source) => source.way === "population");

const yieldsOf = (building: Building, kind: YieldKind, player: Player) =>
  building.yields.filter(({ of, districts }) => of === kind && isOfUse(player, districts, [of]));

const isHelping = (building: Building, kind: YieldKind, player: Player) =>
  building.saves.includes(kind) || yieldsOf(building, kind, player).length > 0;

/** What passes the filters. A search also looks outside the faction and the Era. */
function find<Thing>(
  things: Thing[],
  { q, faction, era, helps }: Filters,
  player: Player,
  read: (thing: Thing) => { building: Building; alsoNamed?: string[]; alsoSays?: EffectLine[] },
): SearchResult<Thing> {
  return search(
    q,
    things.filter((thing) => !helps || isHelping(read(thing).building, helps, player)),
    (thing) => {
      const { building } = read(thing);
      // Nobody can say when something without a fixed Era comes, so it stays.
      return isFor(building, faction) && (!era || (eraOf(building, faction) ?? 0) <= era);
    },
    (thing) => {
      const { building, alsoNamed = [], alsoSays = [] } = read(thing);
      const { ref, onlyFor, givesUnits, sources, effects } = building;
      const who = [ref.name, ...(onlyFor.length === 1 ? [onlyFor[0].name] : [])];
      const others = [...givesUnits.map(({ unit }) => unit.name), ...sources.map(({ from, name }) => from?.name ?? name ?? "")];
      return { who, names: [...who, ...alsoNamed, ...others], does: [{ ref, effects: [...effects, ...alsoSays] }] };
    },
  );
}

export const findImprovements = (improvements: Building[], filters: Filters, player: Player) =>
  find(improvements, filters, player, (building) => ({ building }));

export const findDistricts = (districts: District[], filters: Filters, player: Player) =>
  find(districts, filters, player, ({ building, adjacency, placement, levels }) => ({
    building,
    alsoNamed: levels.flatMap(({ name }) => name ?? []),
    alsoSays: [...adjacency, ...placement.flatMap(({ text, byGame }) => (text && byGame ? { text } : []))],
  }));

/** The Resource Boosters that give a yield. */
export function findBoosters(resources: Resource[], { q, helps }: Filters): Resource[] {
  const helping = resources.filter(({ booster }) => helps && booster.some(({ text }) => helpOf(text).gives.includes(helps)));
  const wordsOfBooster = ({ ref, booster }: Resource): Searchable => ({
    who: [ref.name],
    names: [ref.name],
    does: [{ ref, effects: booster }],
  });
  return search(q, helping, () => true, wordsOfBooster).found;
}

/** The version of a faction shares the row of the common one while both are in the list. */
export function asEntries(buildings: Building[]): Entry[] {
  const isVersionOf = (one: Building, common: Building) =>
    one.standsFor?.key === common.ref.key && one.ref.name === common.ref.name;
  return buildings
    .filter((one) => !buildings.some((common) => isVersionOf(one, common)))
    .map((building) => ({ building, versions: buildings.filter((one) => isVersionOf(one, building)) }));
}

export const asDistrictEntry = (district: District): Entry => ({ building: district.building, versions: [], district });

/** A District nobody builds for what it gives. */
const isAside = ({ building, district }: Entry) =>
  district !== undefined && (district.builtBy !== undefined || building.effects.length + district.adjacency.length === 0);

/** Of those that help: it gives nothing of the yield, it only makes something cheaper. */
export const isSaver = ({ building }: Entry, { helps }: Filters, player: Player): boolean =>
  helps !== undefined && yieldsOf(building, helps, player).length === 0;

/** By name. For a yield: first what always gives it, the most first, and then what depends on something. */
export function inOrder(entries: Entry[], { helps }: Filters, player: Player): Entry[] {
  const amountOf = ({ building }: Entry) => {
    if (!helps) return 0;
    const always = yieldsOf(building, helps, player).filter((one) => !one.when || one.perLevel);
    return always.length > 0 ? always.reduce((sum, one) => sum + (one.amount ?? 0), 0) : -1;
  };
  return entries.toSorted(
    (a, b) =>
      amountOf(b) - amountOf(a) ||
      Number(isAside(a)) - Number(isAside(b)) ||
      a.building.ref.name.localeCompare(b.building.ref.name, "en"),
  );
}

export interface EntryGroup {
  id: string;
  title: string;
  entries: Entry[];
}

/** By an Era the newest stands first, because most of the older ones are built by then. Otherwise from the first one up. */
export function inEras(all: Entry[], filters: Filters, player: Player): EntryGroup[] {
  const { faction, era: byEra } = filters;
  const entries = all.filter((entry) => !isSaver(entry, filters, player));
  const eraOfEntry = ({ building }: Entry) => eraOf(building, faction);
  const eras = Array.from({ length: erasToChoose }, (_, index) => {
    const era = byEra ? erasToChoose - index : index + 1;
    return { id: placeOfEra(era), title: `Era ${era}`, entries: entries.filter((entry) => eraOfEntry(entry) === era) };
  });
  const withoutEra = entries.filter((entry) => eraOfEntry(entry) === undefined);
  return [
    ...eras,
    {
      id: "with-population",
      title: "With a Population",
      entries: withoutEra.filter(({ building }) => needsPopulation(building)),
    },
    { id: "no-fixed-era", title: "No fixed Era", entries: withoutEra.filter(({ building }) => !needsPopulation(building)) },
  ].filter((group) => group.entries.length > 0);
}

/** What only saves stands last, in a group of its own. */
export function saversOf(entries: Entry[], filters: Filters, player: Player): EntryGroup[] {
  const savers = entries.filter((entry) => isSaver(entry, filters, player));
  return filters.helps && savers.length > 0
    ? [{ id: "saves", title: `Saves ${nameOfYield(filters.helps)}`, entries: savers }]
    : [];
}

/** How many more there are that a faction misses only because it cannot have the Population. */
export const needForeignPopulation = (buildings: Building[], { faction, helps }: Filters, player: Player): number =>
  buildings.filter(
    (building) => needsPopulation(building) && !isFor(building, faction) && (!helps || isHelping(building, helps, player)),
  ).length;
