import { entryAddress } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { Ref } from "@/game/types";

/** A link to the page of a thing, which knows the way back. @param list its name, where that says more than the name of the page */
export function useEntryLink(list?: string) {
  const here = useWhereFrom();
  const from = { ...here, name: list ?? here.name };
  return (thing: Ref) => ({ to: entryAddress(thing), state: { thing, from } satisfies StepToThing });
}
