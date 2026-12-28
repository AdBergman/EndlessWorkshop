import type { AddressChanges } from "@/app/useAddress";
import { readEra } from "@/game/eras";
import { isCalled, plain } from "@/game/oldNames";
import { search, type SearchResult } from "@/game/sentences";
import type { Ability, Ref } from "@/game/types";
import type { Unit, UnitClass } from "@/game/unitTypes";
import { eraOf, type PathUnit } from "./paths";

/** The filters that ask for a number. A unit whose value is not known never passes one. */
export const limits = [
  { id: "health", title: "Health ≥", passes: (unit: Unit, limit: number) => (unit.combat?.health ?? -1) >= limit },
  { id: "defense", title: "Defense ≥", passes: (unit: Unit, limit: number) => (unit.combat?.defense ?? -1) >= limit },
  { id: "move", title: "Move ≥", passes: (unit: Unit, limit: number) => (unit.combat?.movement ?? -1) >= limit },
  { id: "upkeep", title: "Upkeep ≤", passes: (unit: Unit, limit: number) => (unit.upkeep ?? Infinity) <= limit },
];

/** Values of the faction filter that are not one faction: units that belong to none, and those of all of one kind. */
export const noFaction = "none";
export const allMajor = "major";
export const allMinor = "minor";

/** Every filter in the address, empty. */
export const noFilters: AddressChanges = Object.fromEntries(
  ["q", "faction", "era", "class", "tier", "with", ...limits.map((limit) => limit.id)].map((name) => [name, null]),
);

/** What passes the filters. Class, step and numbers are strict; a search also looks outside the faction and the Era. */
export function findUnits(
  units: PathUnit[],
  params: URLSearchParams,
  { classes, abilities }: { classes: UnitClass[]; abilities: Map<string, Ability> },
): SearchResult<PathUnit> {
  const wanted = (name: string) => params.get(name) ?? "";
  const era = readEra(params.get("era"));
  const activeLimits = limits.filter((limit) => wanted(limit.id));
  const passing = units.filter(
    (unit) =>
      (!wanted("class") || wanted("class") === unit.unitClass.key) &&
      (!wanted("tier") || wanted("tier") === String(unit.tier)) &&
      (!wanted("with") || relatedTo(unit).some((ref) => ref.key === wanted("with"))) &&
      activeLimits.every((limit) => limit.passes(unit, Number(wanted(limit.id)))),
  );
  const isInside = (unit: PathUnit) =>
    (!wanted("faction") || isOf(unit.faction, wanted("faction"))) &&
    // Nobody can say when a unit without a fixed Era comes, so it stays.
    (!era || (eraOf(unit) ?? 0) <= era);

  return search(wanted("q"), passing, isInside, (unit) => {
    const who = [unit.ref, unit.faction].flatMap((ref) => ref?.name ?? []);
    const others = [unit.unitClass, unit.evolvesFrom, ...relatedTo(unit)].flatMap((ref) => ref?.name ?? []);
    return {
      who,
      names: [...who, ...others],
      does: [
        ...classes.filter((one) => one.ref.key === unit.unitClass.key),
        // What only repeats the class counts as said by the class.
        ...abilitiesOf(unit, abilities).map(({ ref, effects, ofClass }) => ({ ref: ofClass ? unit.unitClass : ref, effects })),
      ],
    };
  });
}

function isOf(faction: Ref | undefined, wanted: string): boolean {
  if (!faction) return wanted === noFaction;
  return wanted === faction.key || wanted === (faction.kind === "majorFaction" ? allMajor : allMinor);
}

/** Its abilities with what they do. */
export const abilitiesOf = (unit: Unit, known: Map<string, Ability>): Ability[] =>
  unit.abilities.map((ref) => known.get(ref.key) ?? { ref, effects: [] });

/** Everything two units can share: their abilities and what gives them. */
export function relatedTo(unit: Unit): Ref[] {
  return [...unit.abilities, ...unit.sources.flatMap((source) => source.from ?? [])];
}

/** Keys of the two factions whose units grow along long paths. The second is a variant of the first. */
const necrophages = ["Faction_Necrophage", "Faction_AlternateNecrophage"];

/** The factions of this tab, as far as the answer has units of them. */
export function pathFactions(units: Unit[]): Ref[] {
  return necrophages.flatMap((key) => units.find((unit) => unit.faction?.key === key)?.faction ?? []);
}

/** From the first form to each last form, step by step. */
export function evolutionPaths(units: Unit[]): Unit[][] {
  const follow = (path: Unit[]): Unit[][] => {
    const next = units.filter((unit) => unit.evolvesFrom?.key === path.at(-1)?.ref.key && !path.includes(unit));
    return next.length ? next.flatMap((unit) => follow([...path, unit])) : [path];
  };
  return units.filter((unit) => !unit.evolvesFrom).flatMap((unit) => follow([unit]));
}

/**
 * Addresses of the old page: `?faction=kin&unitKey=…`, and before that `?unit={name}&origin=`. Undefined when the
 * address is a new one.
 */
export function fromOldAddress(params: URLSearchParams, units: Unit[]): AddressChanges | undefined {
  const old = { unitKey: null, unit: null, origin: null, minor: null, faction: null };
  const key = params.get("unitKey");
  if (key) return { ...old, open: key };

  const faction = params.get("origin") ?? params.get("faction") ?? "";
  const name = params.get("unit");
  if (name) {
    // Several factions have a unit of the same name.
    const named = units.filter((unit) => plain(unit.ref.name) === plain(name) && isCalled(unit.faction, faction));
    return named.length === 1 ? { ...old, open: named[0].ref.key } : { ...old, q: name };
  }
  const isNew = ["", noFaction, allMajor, allMinor].includes(faction) || units.some((unit) => unit.faction?.key === faction);
  return isNew ? undefined : { ...old, faction: units.find((unit) => isCalled(unit.faction, faction))?.faction?.key };
}
