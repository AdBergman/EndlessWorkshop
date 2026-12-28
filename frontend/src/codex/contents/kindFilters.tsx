import { Emblem } from "@/game/Emblem";
import type { KindRow } from "@/game/codexTypes";
import type { Filter, FilterOption } from "@/parts/Filtered";

/** What a list can be narrowed by, under its name in the address. */
const passes = {
  faction: ({ faction }: KindRow, key: string) => (key === noFaction ? !faction : faction?.key === key),
  councilor: ({ councilor }: KindRow, kind: string) => councilor === kind,
};
type FilterName = keyof typeof passes;
const names = Object.keys(passes) as FilterName[];

const noFaction = "none";
export const noKindFilters: Record<FilterName, null> = { faction: null, councilor: null };

/** @param params may ask for something that this list has not: then it is no filter. */
export const passesAll = (row: KindRow, params: URLSearchParams, without?: FilterName) =>
  names.every((name) => name === without || !params.get(name) || passes[name](row, params.get(name)!));

/** @param found what a search has left of them */
export function kindFilters(rows: KindRow[], found: KindRow[], params: URLSearchParams): Filter[] {
  const filter = (name: FilterName, title: string, options: FilterOption[]): Filter => ({
    name,
    title,
    options,
    count: (value) => found.filter((row) => passesAll(row, params, name) && passes[name](row, value)).length,
  });
  return [filter("councilor", "Councilor", councilors(rows)), filter("faction", "Faction", factions(rows))].filter(({ options }) => options.length > 1);
}

function factions(rows: KindRow[]): FilterOption[] {
  const all = new Map(rows.flatMap(({ faction }) => (faction ? [[faction.key, faction]] : [])));
  const options = [...all.values()]
    .toSorted((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, "en"))
    .map((faction) => ({ value: faction.key, name: faction.name, icon: <Emblem faction={faction} /> }));
  return options.length > 0 && rows.some(({ faction }) => !faction) ? [...options, { value: noFaction, name: "No faction" }] : options;
}

const councilors = (rows: KindRow[]) =>
  [...new Set(rows.flatMap(({ councilor }) => councilor ?? []))].toSorted().map((kind) => ({ value: kind, name: withoutCouncilor(kind), words: kind }));

/** "Defense Councilor", under a title that says the rest. */
export const withoutCouncilor = (kind: string) => kind.replace(/ Councilor$/, "");
