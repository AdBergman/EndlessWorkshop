import { createContext, use } from "react";
import { useLocation } from "react-router-dom";
import type { Ref } from "@/game/types";
import { sectionAt } from "./sections";

/** The page on which somebody followed a link. */
export interface WhereFrom {
  /** "Greatsword, in Units". */
  name: string;
  address: string;
  /** So many steps back in the browser. */
  steps: number;
}

/** What a link tells the page it leads to: that one says where it leads back to, and has a name before it has its answer. */
export interface StepToThing {
  thing: Ref;
  from?: WhereFrom;
  /** Chosen from the list beside the last one: the keyboard stays in that list. */
  staysInList?: boolean;
}

/** What a part of a page is about, for the links in it: the thing in a panel, or that of the whole page. */
export const PlaceName = createContext<string | undefined>(undefined);

export function useWhereFrom(): WhereFrom {
  const name = use(PlaceName);
  const location = useLocation();
  const section = sectionAt(location)?.name ?? "Back";
  return {
    // Every entry is in the Codex, so its name is enough.
    name: !name ? section : section === "Codex" ? name : `${name}, in ${section}`,
    address: location.pathname + location.search + location.hash,
    steps: 1,
  };
}
