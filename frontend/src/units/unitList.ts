import type { AddressChanges } from "@/app/useAddress";
import { isGoodAgainst } from "@/game/against";
import { readEra } from "@/game/eras";
import { isCalled, plain } from "@/game/oldNames";
import { search, type SearchResult } from "@/game/sentences";
import type { Ability, Ref } from "@/game/types";
import { eraOf, type PathUnit } from "@/game/units/paths";
import type { ClassBonus, Combat, Unit, UnitClass } from "@/game/unitTypes";
import { withGained, type Gained } from "./veterancy";

/** The filters that ask for a number. A unit whose value is not known never passes one. */
export const limits = [
  { id: "health", title: "Health ≥", label: "Health at least", passes: (limit: number, _: Unit, combat?: Combat) => (combat?.health ?? -1) >= limit },
  { id: "defense", title: "Defense ≥", label: "Defense at least", passes: (limit: number, _: Unit, combat?: Combat) => (combat?.defense ?? -1) >= limit },
  { id: "move", title: "Move ≥", label: "Move at least", passes: (limit: number, _: Unit, combat?: Combat) => (combat?.movement ?? -1) >= limit },
  { id: "upkeep", title: "Upkeep ≤", label: "Upkeep at most", passes: (limit: number, { upkeep }: Unit) => (upkeep ?? Infinity) <= limit },
];

/** Every faction with a unit: the major ones first, then by name. */
export function factionsOf(units: PathUnit[]): Ref[] {
  const all = new Map(units.flatMap(({ faction }) => (faction ? [[faction.key, faction]] : [])));
  return [...all.values()].sort((a, b) => a.kind.localeCompare(b.kind, "en") || a.name.localeCompare(b.name, "en"));
}

/** Values of the faction filter that are not one faction: units that belong to none, and those of all of one kind. */
export const noFaction = "none";
export const allMajor = "major";
export const allMinor = "minor";

/** Every filter in the address, empty. */
export const noFilters: AddressChanges = Object.fromEntries(
  ["q", "faction", "era", "class", "against", "tier", "with", ...limits.map((limit) => limit.id)].map((name) => [name, null]),
);

/** Everything that the address says about a comparison, empty. */
export const noComparison: AddressChanges = { compare: null, at: null, levels: null };

export interface Known {
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  classBonuses: ClassBonus[];
  /** The numbers that are asked for are those of the chosen level of veterancy. */
  gained: Gained;
}

/** What passes each choice of a filter. */
export const passes = {
  class: (unit: PathUnit, key: string) => unit.unitClass.key === key,
  tier: (unit: PathUnit, step: string) => `${unit.tier}` === step,
  faction: (unit: PathUnit, wanted: string) => isOf(unit.faction, wanted),
  // Nobody can say when a unit without a fixed Era comes, so it stays.
  era: (unit: PathUnit, era: string) => (eraOf(unit) ?? 0) <= (readEra(era) ?? Infinity),
  against: (unit: PathUnit, foe: string, { classBonuses }: Known) => isGoodAgainst(unit.unitClass, foe, classBonuses),
};

/** What passes the filters. A search also looks outside the faction and the Era; the others are strict. */
export function findUnits(units: PathUnit[], params: URLSearchParams, known: Known): SearchResult<PathUnit> {
  const { classes, abilities, gained } = known;
  const wanted = (name: string) => params.get(name) ?? "";
  const meets = (name: keyof typeof passes) => (unit: PathUnit) => !wanted(name) || passes[name](unit, wanted(name), known);
  const activeLimits = limits.filter((limit) => wanted(limit.id));
  const passing = units
    .filter(meets("class"))
    .filter(meets("tier"))
    .filter(meets("against"))
    .filter((unit) => !wanted("with") || relatedTo(unit).some((ref) => ref.key === wanted("with")))
    .filter((unit) => {
      const combat = unit.combat ? withGained(unit.combat, gained) : undefined;
      return activeLimits.every((limit) => limit.passes(Number(wanted(limit.id)), unit, combat));
    });
  const isInside = (unit: PathUnit) => meets("faction")(unit) && meets("era")(unit);

  return search(wanted("q"), passing, isInside, (unit) => {
    const who = [unit.ref, unit.faction].flatMap((ref) => ref?.name ?? []);
    const others = [unit.unitClass, ...relatedTo(unit)].flatMap((ref) => ref?.name ?? []);
    return {
      name: unit.ref.name,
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

/** Everything two units can share: their abilities, what gives them and what they evolve from. */
export function relatedTo(unit: Unit): Ref[] {
  return [...unit.abilities, ...unit.sources.flatMap((source) => source.from ?? []), ...(unit.evolvesFrom ? [unit.evolvesFrom] : [])];
}

/**
 * Addresses of the pages before this one: with the four views that are one table now, `?faction=kin&unitKey=…`, and before that
 * `?unit={name}&origin=`. Undefined when the address is a new one.
 */
export function fromOldAddress(params: URLSearchParams, units: Unit[]): AddressChanges | undefined {
  // The tree had no sorting.
  const view = params.has("view") && { view: null, ...(params.get("view") === "paths" && { sort: null }) };
  const old = { ...view, unitKey: null, unit: null, origin: null, minor: null, faction: null };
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
  if (isNew) return view || undefined;
  return { ...old, faction: units.find((unit) => isCalled(unit.faction, faction))?.faction?.key };
}
