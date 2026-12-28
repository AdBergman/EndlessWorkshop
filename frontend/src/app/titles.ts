import { titled } from "@/components/Seo/routeSeo";
import { oneOf } from "@/game/kinds";
import type { Kind, Ref } from "@/game/types";

/** What a title needs to know about a thing. */
export interface Titled {
  ref: Ref;
  faction?: Ref;
  /** Only for these. One alone is its owner. */
  onlyFor?: Ref[];
  era?: number;
}

/** Of these several factions have one with the same name. */
const sharedNames: Kind[] = ["factionAction", "improvement", "technology", "trait"];
const alwaysWithFaction: Kind[] = ["unit", "hero"];
/** A phone and a tab cut at the right. */
const mostLetters = 60;

/** What a skill of a hero is called, also when the entry is that of its ability. */
export const heroSkill = "Hero Skill";

function kindOf(kind: Kind, era?: number): string {
  if (kind === "heroSkill") return heroSkill;
  return kind === "technology" && era ? `Technology, Era ${era}` : oneOf(kind);
}

/**
 * "Archer · Kin of Sheredyn Unit | Endless Legend 2". The page of the thing in the encyclopedia has the same title: SearchResult.java.
 * @param isShared another one of its kind has the same name
 * @param kind instead of the usual word for what it is
 */
export function titleOf(thing: Titled, isShared = false, kind?: string): string {
  const { ref, faction, onlyFor = [], era } = thing;
  if (ref.kind === "term") return titled(`${ref.name} explained`);
  const owner = faction ?? (onlyFor.length === 1 ? onlyFor[0] : undefined);
  const isSaid = alwaysWithFaction.includes(ref.kind) || (isShared && sharedNames.includes(ref.kind));
  const what = kind ?? kindOf(ref.kind, era);
  const title = titled(`${ref.name} · ${owner && isSaid ? `${owner.name} ` : ""}${what}`);
  return ref.kind === "status" && title.length > mostLetters ? titled(ref.name) : title;
}

/** The same for one row of a table that has all of its kind. */
export const titleOfRow = (thing: Titled, all: Titled[]) =>
  titleOf(thing, all.some(({ ref }) => ref.key !== thing.ref.key && ref.kind === thing.ref.kind && ref.name === thing.ref.name));
