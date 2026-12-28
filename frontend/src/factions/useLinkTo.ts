import { addressOf } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { Ref } from "@/game/types";

/** For the name of a row that leads to the page of its thing, which then has the way back. */
export function useLinkTo() {
  const from = useWhereFrom();
  return (thing: Ref) => ({ to: addressOf(thing), state: { thing, from } satisfies StepToThing });
}
