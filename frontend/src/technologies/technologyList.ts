import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import type { Ref, Text } from "@/game/types";

/** The Eras one after the other, in each the fields, and in those the names. What a quest gives is last. */
export function inPageOrder(technologies: Technology[]): Technology[] {
  return technologies.toSorted(
    (a, b) =>
      (a.era ?? Infinity) - (b.era ?? Infinity) ||
      a.field.localeCompare(b.field, "en") ||
      a.ref.name.localeCompare(b.ref.name, "en"),
  );
}

/** Something without factions of its own is for all of them. */
const includes = (onlyFor: Ref[], faction: Pick<Named, "key">) =>
  onlyFor.length === 0 || onlyFor.some((other) => other.key === faction.key);

/** Without a faction everything is. */
export const isFor = (technology: Technology, faction: Pick<Named, "key"> | undefined) =>
  !faction || includes(technology.onlyFor, faction);

/** Every faction begins with some technologies: one of its traits gives them. They cost nothing, and they count. */
export const startingOf = (technologies: Technology[], faction: Pick<Named, "key">) =>
  technologies.filter(
    (technology) =>
      isFor(technology, faction) &&
      technology.sources.some((source) => source.way === "trait" && includes(source.onlyFor, faction)),
  );

/** The factions that can research, by name. Each of them has technologies that not all others have. */
export function factionsOf(technologies: Technology[]): Ref[] {
  const byKey = new Map(technologies.flatMap(({ onlyFor }) => onlyFor).map((faction) => [faction.key, faction]));
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** "Last Lords", or for most of them "All but Last Lords". */
export function forWhom({ onlyFor }: Technology, factions: Ref[]): string {
  const names = (some: Ref[]) => some.map((faction) => faction.name).join(", ");
  if (onlyFor.length === 0) return "All";
  if (onlyFor.length <= factions.length / 2) return names(onlyFor);
  return `All but ${names(factions.filter((faction) => !includes(onlyFor, faction)))}`;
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

export interface Found {
  technologies: Technology[];
  /** The parts of the search that no technology of the faction has. They are shown from the others. */
  fromOthers: string[];
  /** So many more of the other factions would be found too. */
  moreOfOthers: number;
}

/** A comma means "or". The field stays as it is, but what a faction does not have is looked for in the others. */
export function matching(technologies: Technology[], { q, field, faction }: Filters): Found {
  const inField = technologies.filter((technology) => !field || technology.field === field);
  const own = inField.filter((technology) => isFor(technology, faction));
  const parts = q.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return { technologies: own, fromOthers: [], moreOfOthers: 0 };

  const found = new Set<Technology>();
  const others = new Set<Technology>();
  const fromOthers: string[] = [];
  for (const part of parts) {
    const everywhere = inField.filter((technology) => hasWords(technology, part));
    const mine = everywhere.filter((technology) => own.includes(technology));
    if (mine.length === 0 && everywhere.length > 0) fromOthers.push(part);
    for (const technology of mine.length > 0 ? mine : everywhere) found.add(technology);
    for (const technology of everywhere) others.add(technology);
  }
  return {
    technologies: inField.filter((technology) => found.has(technology)),
    fromOthers,
    moreOfOthers: others.size - found.size,
  };
}

/** All words stand in its name and the names of what it opens, or all of them in one and the same line. */
function hasWords(technology: Technology, part: string): boolean {
  const words = plain(part).split(/\s+/);
  const names = [
    technology.ref.name,
    ...technology.unlocks.map((unlock) => unlock.thing?.name ?? unlock.name ?? ""),
    ...technology.gives.map((gift) => gift.thing?.name ?? ""),
  ].join(" ");
  const lines = [...technology.effects.map((line) => line.text), ...technology.unlocks.map((unlock) => unlock.text ?? [])];
  return [names, ...lines.map(textOf)].some((text) => words.every((word) => plain(text).includes(word)));
}

const textOf = (text: Text) => text.map((piece) => piece.text ?? "").join("");
const plain = (text: string) => text.toLowerCase().replaceAll("’", "'");
