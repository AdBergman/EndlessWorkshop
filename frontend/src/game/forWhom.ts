import { isFor } from "./isFor";
import { useExtra } from "./load";
import type { InfoAnswer, Ref } from "./types";

const and = new Intl.ListFormat("en-GB");

/** "the Last Lords and the Tahuks". */
export const theFactions = (factions: Ref[]) => and.format(factions.map(({ name }) => `the ${name}`));

/**
 * The factions that a game can be played with, to say whom these things are for in as few names as possible. Undefined while they are on the
 * way, and where nothing has a name to save: then they are not asked for.
 */
export const useFactions = (things: { onlyFor: Ref[] }[]): Ref[] | undefined =>
  useExtra<InfoAnswer>(things.some(({ onlyFor }) => onlyFor.length > 1) ? "/info" : undefined)?.majorFactions;

/** Who cannot have something that most can have. Empty: only a few have it, or all of them, or nobody knows yet who there is. */
export function exceptionsOf(onlyFor: Ref[], all: Ref[] = []): Ref[] {
  const others = all.filter((faction) => !isFor({ onlyFor }, faction));
  return others.length < onlyFor.length ? others : [];
}

/** "only for the Last Lords", "not for the Tahuks". Undefined where all of them have it. */
export function forWhom(onlyFor: Ref[], all: Ref[] | undefined): string | undefined {
  if (onlyFor.length === 0) return undefined;
  const others = exceptionsOf(onlyFor, all);
  return others.length > 0 ? `not for ${theFactions(others)}` : `only for ${theFactions(onlyFor)}`;
}

/** Who has it, as a name in front of something: "Last Lords", "All but the Tahuks". */
export function whoHas(onlyFor: Ref[], all: Ref[] | undefined): string {
  const others = exceptionsOf(onlyFor, all);
  return others.length > 0 ? `All but ${theFactions(others)}` : onlyFor.map(({ name }) => name).join(", ");
}
