import type { Player } from "@/game/buildings/forPlayer";
import type { Building, Resource } from "@/game/cityTypes";
import { helpOf } from "@/game/helpsWith";
import { isFor } from "@/game/isFor";
import { search, type SearchResult } from "@/game/sentences";
import type { Kind, Ref } from "@/game/types";
import type { Unit } from "@/game/unitTypes";
import type { Filters } from "./cityList";

/* The resources, and what is paid with them. */

/** For what a City is short of, a resource helps with its Resource Booster. */
export function findResources(resources: Resource[], { q, helps }: Filters): SearchResult<Resource> {
  const helping = resources.filter(({ booster }) => !helps || booster.some(({ text }) => helpOf(text).gives.includes(helps)));
  return search(
    q,
    helping,
    () => true,
    ({ ref, booster, extractor, givenBy }) => ({
      name: ref.name,
      who: [ref.name],
      names: [ref, ...(extractor ? [extractor.ref] : []), ...givenBy.map((giver) => giver.ref)].map(({ name }) => name),
      does: [{ ref, effects: booster }],
    }),
  );
}

/** What it gives as a Resource Booster, as if a building gave it. */
export const boosterOf = ({ booster }: Resource) => ({
  effects: booster.map((line) => ({ ...line, districts: [] })),
  givesUnits: [],
});

/** The game's picture of it stands beside its name in the lines of its Extractor. */
export const pictureOfResource = ({ ref, extractor }: Resource): string | undefined =>
  extractor?.effects.flatMap(({ text }) => text).find((piece) => piece.icon && piece.text?.includes(ref.name))?.icon;

/** What can be paid with a resource, in the order in which a page names it. */
export const payers: { kind: Kind; one: string; many: string }[] = [
  { kind: "unit", one: "unit", many: "units" },
  { kind: "improvement", one: "improvement", many: "improvements" },
  { kind: "district", one: "District", many: "Districts" },
  { kind: "extractor", one: "Extractor", many: "Extractors" },
];

/** What a faction can have of the things that are paid with a resource. Whose a unit is stands only in the answer about units. */
export function isOwn({ faction }: Player, buildings: Building[], units: Unit[] = []) {
  return ({ kind, key }: Ref): boolean => {
    if (!faction || kind === "extractor") return true;
    if (kind === "unit") {
      const unit = units.find((one) => one.ref.key === key);
      // One that belongs to no faction is for all of them.
      return unit !== undefined && (!unit.faction || unit.faction.key === faction.key);
    }
    return buildings.some((building) => building.ref.key === key && isFor(building, faction));
  };
}

/** "23 units · 2 Extractors". For a faction only what it can have, as soon as it is known whose the units are. */
export function paidInWords({ usedBy }: Resource, player: Player, buildings: Building[], units?: Unit[]): string {
  const isPaid = isOwn(player, buildings, units);
  return payers
    .flatMap(({ kind, one, many }) => {
      const all = usedBy.filter((thing) => thing.kind === kind);
      const isUnknown = kind === "unit" && player.faction && !units;
      const amount = (isUnknown ? all : all.filter(isPaid)).length;
      return amount > 0 ? `${amount} ${amount === 1 ? one : many}${isUnknown ? " of all factions" : ""}` : [];
    })
    .join(" · ");
}
