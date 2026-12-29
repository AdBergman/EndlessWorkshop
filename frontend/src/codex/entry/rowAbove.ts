import { createContext, use } from "react";
import type { EffectLine, Ref, Text } from "@/game/types";

/** What stands in the row of a table already, over an entry that is opened in it. Its details do not say that again. */
export interface RowAbove {
  /** The keys of what it names. */
  names: Set<string>;
  /** Its text and its lines. */
  saysLines: boolean;
  /** Also the lines that never happen. */
  saysNever: boolean;
  /** What it leaves out of the text. */
  rest?: Text;
  /** The lines that it leaves out. */
  lines?: EffectLine[];
}

/** Undefined on the page of an entry, which says everything itself. */
export const RowAbove = createContext<RowAbove | undefined>(undefined);

/** Whether the row has named all of these. */
export function useIsNamed(): (things: Ref[]) => boolean {
  const row = use(RowAbove);
  return (things) => !!row && things.every(({ key }) => row.names.has(key));
}
