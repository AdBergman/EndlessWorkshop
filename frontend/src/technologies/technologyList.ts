import { isFor } from "@/game/isFor";
import { search, type Searchable, type SearchResult } from "@/game/sentences";
import type { Technology } from "@/game/technologyTypes";
import type { InfoAnswer, MajorFaction, Ref } from "@/game/types";
import { whatHelps, type Question } from "./whatHelps";

/** The Eras one after the other, in each the fields, and in those the names. What a quest gives is last. */
export function inPageOrder(technologies: Technology[]): Technology[] {
  return technologies.toSorted(
    (a, b) =>
      (a.era ?? Infinity) - (b.era ?? Infinity) ||
      a.field.localeCompare(b.field, "en") ||
      a.ref.name.localeCompare(b.ref.name, "en"),
  );
}

/**
 * The factions that can research, by name. Each of them has technologies that not all others have.
 * @param info says what is worth nothing to a faction. The page can do without it
 */
export function factionsOf(technologies: Technology[], info?: InfoAnswer): MajorFaction[] {
  const byKey = new Map(technologies.flatMap(({ onlyFor }) => onlyFor).map((faction) => [faction.key, faction]));
  const noUseFor = (faction: Ref) => info?.majorFactions.find(({ key }) => key === faction.key)?.noUseFor ?? [];
  return [...byKey.values()]
    .map((faction) => ({ ...faction, noUseFor: noUseFor(faction) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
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
  faction?: MajorFaction;
  /** Only what no other faction has. */
  isOwn?: boolean;
  /** What they shall help with. */
  question?: Question;
}

const isOnlyFor = ({ onlyFor }: Technology, faction?: Ref) => onlyFor.length === 1 && onlyFor[0].key === faction?.key;

/** The field stays as it is, but what a faction does not have is looked for in the others. */
export function findTechnologies(technologies: Technology[], filters: Filters): SearchResult<Technology> {
  const { q, field, faction, isOwn, question } = filters;
  return search(
    q,
    technologies.filter(
      (technology) =>
        (!field || technology.field === field) &&
        (!isOwn || isOnlyFor(technology, faction)) &&
        (!question || whatHelps(technology, question).length > 0),
    ),
    (technology) => isFor(technology, faction),
    whatToRead,
  );
}

const whatToRead = ({ ref, unlocks, gives, effects }: Technology): Searchable => ({
  name: ref.name,
  names: [ref.name, ...unlocks.map(({ thing, name }) => thing?.name ?? name ?? ""), ...gives.map(({ thing }) => thing?.name ?? "")],
  // "Persuasion" is no answer to "dust per turn".
  who: [],
  does: [{ ref, effects: [...effects, ...unlocks.flatMap(({ text }) => (text ? { text } : []))] }],
});
