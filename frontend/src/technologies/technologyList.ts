import type { Named } from "@/game/named";
import { search, type Searchable, type SearchResult } from "@/game/sentences";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";

/** The Eras one after the other, in each the fields, and in those the names. What a quest gives is last. */
export function inPageOrder(technologies: Technology[]): Technology[] {
  return technologies.toSorted(
    (a, b) =>
      (a.era ?? Infinity) - (b.era ?? Infinity) ||
      a.field.localeCompare(b.field, "en") ||
      a.ref.name.localeCompare(b.ref.name, "en"),
  );
}

/** Something without factions of its own is for all of them. Without a faction everything is. */
export const isFor = ({ onlyFor }: Pick<Technology, "onlyFor">, faction: Pick<Named, "key"> | undefined) =>
  !faction || onlyFor.length === 0 || onlyFor.some((other) => other.key === faction.key);

/** Every faction begins with some technologies: one of its traits gives them. They cost nothing, and they count. */
export const startingOf = (technologies: Technology[], faction: Pick<Named, "key">) =>
  technologies.filter(
    (technology) =>
      isFor(technology, faction) &&
      technology.sources.some((source) => source.way === "trait" && isFor(source, faction)),
  );

/** The factions that can research, by name. Each of them has technologies that not all others have. */
export function factionsOf(technologies: Technology[]): Ref[] {
  const byKey = new Map(technologies.flatMap(({ onlyFor }) => onlyFor).map((faction) => [faction.key, faction]));
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** "Last Lords", or for most of them "All but Last Lords". */
export function forWhom(technology: Technology, factions: Ref[]): string {
  const { onlyFor } = technology;
  const names = (some: Ref[]) => some.map((faction) => faction.name).join(", ");
  if (onlyFor.length === 0) return "All";
  if (onlyFor.length <= factions.length / 2) return names(onlyFor);
  return `All but ${names(factions.filter((faction) => !isFor(technology, faction)))}`;
}

/** What most technologies of an Era cost at least. The others say their own price. */
export function usualPrice(technologies: Technology[], era: number): number | undefined {
  const prices = technologies.flatMap((technology) => (technology.era === era ? (technology.lowestPrice ?? []) : []));
  const howOften = (price: number) => prices.filter((other) => other === price).length;
  return prices.toSorted((a, b) => howOften(b) - howOften(a)).at(0);
}

export interface Filters {
  q: string;
  field: string;
  faction?: Named;
}

/** The field stays as it is, but what a faction does not have is looked for in the others. */
export const findTechnologies = (technologies: Technology[], { q, field, faction }: Filters): SearchResult<Technology> =>
  search(
    q,
    technologies.filter((technology) => !field || technology.field === field),
    (technology) => isFor(technology, faction),
    whatToRead,
  );

const whatToRead = ({ ref, unlocks, gives, effects }: Technology): Searchable => ({
  names: [ref.name, ...unlocks.map(({ thing, name }) => thing?.name ?? name ?? ""), ...gives.map(({ thing }) => thing?.name ?? "")],
  // "Persuasion" is no answer to "dust per turn".
  who: [],
  does: [{ ref, effects: [...effects, ...unlocks.flatMap(({ text }) => (text ? { text } : []))] }],
});
