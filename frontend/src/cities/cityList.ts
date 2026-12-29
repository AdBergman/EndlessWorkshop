import { yieldsOf, type Player } from "@/game/buildings/forPlayer";
import type { Building, District, DistrictTraits } from "@/game/cityTypes";
import { helpOf } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import type { Named } from "@/game/named";
import { firstPrice } from "@/game/price";
import { search, type SearchResult } from "@/game/sentences";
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

/** A building as far as its Era goes. */
export type Dated = Pick<Entry, "building" | "district">;

export interface Filters {
  q: string;
  faction?: MajorFaction;
  /** What can be had by then. */
  era?: number;
  /** Only what does not come with an Era. */
  withoutEra?: boolean;
  /** Only these, by their keys: what the minor factions bring. */
  ofMinor?: Set<string>;
  helps?: YieldKind;
}

/** The first Era for a faction. For all of them, the one in which most can have it. Undefined: it does not come with an Era. */
export function eraOf({ building, district }: Dated, faction?: Named): number | undefined {
  const { era, eraByFaction, sources } = building;
  const own = eraByFaction.find((one) => one.faction.key === faction?.key)?.era;
  // What needs nothing is there from the start.
  const isFromTheStart = sources.length === 0 && !(district && isUnexplained(district));
  return own ?? erasOf(building)[0]?.era ?? era ?? (isFromTheStart ? 1 : undefined);
}

/** The Eras in which factions can have it first, the most frequent one before the others. Empty: the same for all of them. */
export function erasOf({ eraByFaction }: Building): { era: number; factions: Ref[] }[] {
  return [...new Set(eraByFaction.map(({ era }) => era))]
    .sort((a, b) => a - b)
    .map((era) => ({ era, factions: eraByFaction.filter((one) => one.era === era).map(({ faction }) => faction) }))
    .sort((a, b) => b.factions.length - a.factions.length);
}

/** No City builds it, and the game data does not say who does. */
export const isUnexplained = ({ builtBy, building: { costs, sources } }: District): boolean =>
  !builtBy && costs.length + sources.length === 0;

/** The ways that are open for a faction. Whom each is for is left out where it says no more than the building does. */
export function sourcesFor({ sources, onlyFor }: Building, faction?: MajorFaction): Source[] {
  const isForAllOfThem = (source: Source) => onlyFor.length > 0 && onlyFor.every((one) => isFor(source, one));
  return sources
    .filter((source) => isFor(source, faction))
    .map((source) => (faction || isForAllOfThem(source) ? { ...source, onlyFor: [] } : source));
}

const needsPopulation = ({ sources }: Building) => sources.some((source) => source.way === "population");

/** What the traits of a faction add to a District. */
export const traitsFor = ({ traits }: District, faction?: Pick<Named, "key">): DistrictTraits | undefined =>
  traits.find((one) => one.faction.key === faction?.key);

/** What the traits of a faction add to nearly every District, and to how many of these. */
export function addedToMost(districts: District[], faction?: MajorFaction): { line: EffectLine; amount: number }[] {
  const lines = districts.flatMap((district) => traitsFor(district, faction)?.general ?? []);
  const byWords = Map.groupBy(lines, ({ text }) => JSON.stringify(text));
  return [...byWords.values()].map((same) => ({ line: same[0], amount: same.length }));
}

/** The traits of the faction make it give some. */
const isHelpedByTraits = ({ district }: Dated, kind: YieldKind, { faction }: Player) =>
  district !== undefined && (traitsFor(district, faction)?.lines.some((line) => helpOf(line, kind) === "gives") ?? false);

const isHelping = (thing: Dated, kind: YieldKind, player: Player) =>
  thing.building.saves.includes(kind) || yieldsOf(thing.building, kind, player).length > 0 || isHelpedByTraits(thing, kind, player);

/** What passes the filters. A search also looks outside the faction and the Era. */
function find<Thing>(
  things: Thing[],
  { q, faction, era, withoutEra, ofMinor, helps }: Filters,
  player: Player,
  read: (thing: Thing) => Dated & { alsoNamed?: string[]; alsoSays?: EffectLine[] },
): SearchResult<Thing> {
  return search(
    q,
    things.filter((thing) => !helps || isHelping(read(thing), helps, player)),
    (thing) => {
      const known = read(thing);
      const first = eraOf(known, faction);
      if (ofMinor && !ofMinor.has(known.building.ref.key)) return false;
      // Nobody can say when something without a fixed Era comes, so it stays.
      return isFor(known.building, faction) && (withoutEra ? first === undefined : !era || (first ?? 0) <= era);
    },
    (thing) => {
      const { building, alsoNamed = [], alsoSays = [] } = read(thing);
      const { ref, onlyFor, givesUnits, sources, effects } = building;
      const who = [ref.name, ...(onlyFor.length === 1 ? [onlyFor[0].name] : [])];
      const others = [...givesUnits.map(({ unit }) => unit.name), ...sources.map(({ from, name }) => from?.name ?? name ?? "")];
      return { name: ref.name, who, names: [...who, ...alsoNamed, ...others], does: [{ ref, effects: [...effects, ...alsoSays] }] };
    },
  );
}

/** What passes the filters, as rows, and everything is counted in rows. */
export function findImprovements(improvements: Building[], filters: Filters, player: Player): SearchResult<Entry> {
  const read = (building: Building) => ({ building });
  const result = find(improvements, filters, player, read);
  const found = asEntries(result.found);
  const everywhere = result.more > 0 ? find(improvements, { q: filters.q, helps: filters.helps }, player, read).found : result.found;
  return { ...result, found, more: asEntries(everywhere).length - found.length };
}

export const findDistricts = (districts: District[], filters: Filters, player: Player) =>
  find(districts, filters, player, (district) => ({
    building: district.building,
    district,
    alsoNamed: district.levels.flatMap(({ name }) => name ?? []),
    alsoSays: [
      ...district.adjacency,
      ...(player.faction ? (traitsFor(district, player.faction)?.lines ?? []) : district.traits.flatMap(({ lines }) => lines)),
      ...district.placement.flatMap(({ text, byGame }) => (text && byGame ? { text } : [])),
    ],
  }));

/** The version of a faction shares the row of the common one while both are in the list. */
export const asEntries = (buildings: Building[]): Entry[] =>
  buildings
    .filter((one) => !buildings.some((common) => isVersionOf(one, common)))
    .map((building) => ({ building, versions: versionsOf(building, buildings) }));

const isVersionOf = (one: Building, common: Building) =>
  one.standsFor?.key === common.ref.key && one.ref.name === common.ref.name;

/** What single factions have in its place under the same name. */
export const versionsOf = (building: Building, all: Building[]): Building[] => all.filter((one) => isVersionOf(one, building));

export const asDistrictEntry = (district: District): Entry => ({ building: district.building, versions: [], district });

/** A District nobody builds for what it gives. */
const isAside = ({ building, district }: Entry) =>
  district !== undefined && (district.builtBy !== undefined || building.effects.length + district.adjacency.length === 0);

/** Of those that help: it gives nothing of the yield, it only makes something cheaper. */
export const isSaver = (entry: Entry, { helps }: Filters, player: Player): boolean =>
  helps !== undefined && yieldsOf(entry.building, helps, player).length === 0 && !isHelpedByTraits(entry, helps, player);

const priceOf = ({ building }: Entry) => building.costs.map((cost) => firstPrice(cost).price ?? Infinity)[0] ?? Infinity;

/** The cheapest first. For a yield: first what always gives it, the most first, and then what depends on something. */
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
      // Two without a price are alike.
      (priceOf(a) === priceOf(b) ? 0 : priceOf(a) - priceOf(b)) ||
      a.building.ref.name.localeCompare(b.building.ref.name, "en"),
  );
}

/** How many more there are that a faction misses only because it cannot have the Population. */
export const needForeignPopulation = (buildings: Building[], { faction, helps }: Filters, player: Player): number =>
  buildings.filter(
    (building) => needsPopulation(building) && !isFor(building, faction) && (!helps || isHelping({ building }, helps, player)),
  ).length;
