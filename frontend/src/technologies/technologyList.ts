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
  era?: number;
  /** What has to be there before it. */
  needs?: Need;
  /** What they shall help with. */
  question?: Question;
}

export type Need = keyof typeof isNeeded;

const isNeeded = {
  nothing: ({ era, requires, excludes }: Technology) => era !== undefined && requires.length + excludes.length === 0,
  technology: ({ requires }: Technology) => requires.length > 0,
  choice: ({ excludes }: Technology) => excludes.length > 0,
  quest: ({ era }: Technology) => era === undefined,
};

/** What can be asked for, in the order of the page. */
export const needs: { value: Need; name: string; words: string }[] = [
  { value: "nothing", name: "Era only", words: "Requires only its Era" },
  { value: "technology", name: "Another technology", words: "Requires another technology" },
  { value: "choice", name: "A choice between two", words: "A choice between two" },
  { value: "quest", name: "A quest", words: "Requires a quest" },
];

const isOnlyFor = ({ onlyFor }: Technology, faction?: Ref) => onlyFor.length === 1 && onlyFor[0].key === faction?.key;

/** All filters stay as they are, but what a faction does not have is looked for in the others. */
export function findTechnologies(technologies: Technology[], filters: Filters): SearchResult<Technology> {
  const { q, field, faction, isOwn, era, needs, question } = filters;
  return search(
    q,
    technologies.filter(
      (technology) =>
        (!field || technology.field === field) &&
        (!isOwn || isOnlyFor(technology, faction)) &&
        (!era || technology.era === era) &&
        (!needs || isNeeded[needs](technology)) &&
        (!question || whatHelps(technology, question).length > 0),
    ),
    (technology) => isFor(technology, faction),
    whatToRead,
  );
}

/** How many would be left with a choice in one filter, together with the others. */
export function amountWith(technologies: Technology[], filters: Filters, choice: Partial<Filters>): number {
  const { faction } = { ...filters, ...choice };
  return findTechnologies(technologies, { ...filters, ...choice }).found.filter((technology) => isFor(technology, faction)).length;
}

const whatToRead = ({ ref, unlocks, gives, effects }: Technology): Searchable => ({
  name: ref.name,
  names: [ref.name, ...unlocks.map(({ thing, name }) => thing?.name ?? name ?? ""), ...gives.map(({ thing }) => thing?.name ?? "")],
  // "Persuasion" is no answer to "dust per turn".
  who: [],
  does: [{ ref, effects: [...effects, ...unlocks.flatMap(({ text }) => (text ? { text } : []))] }],
});
