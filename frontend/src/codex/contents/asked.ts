import { isKind } from "@/game/kinds";
import { listOfKind, type CodexList } from "../lists";
import { listElsewhere } from "./contents";

/** A letter alone finds nothing, on the server too. */
const fewestLetters = 2;
/** So many are drawn at once. */
const first = 100;
/** So many the server gives at most. */
export const most = 500;

/** What the address of the contents asks for. */
export interface Asked {
  /** Empty for the whole list of a kind. */
  question: string;
  list?: CodexList;
  /** The list has its table here. That of the Units is on their own page, but a search finds them here too. */
  isTable: boolean;
  /** Also those after the first hundred. */
  isAll: boolean;
}

export function askedFor(params: URLSearchParams): Asked {
  const typed = (params.get("q") ?? "").trim();
  const kind = params.get("kind");
  const isTable = isKind(kind) && !listElsewhere(kind);
  return {
    question: typed.length < fewestLetters ? "" : typed,
    list: isKind(kind) ? listOfKind(kind) : undefined,
    isTable,
    // A table has its rows already, and asks only which of them stay.
    isAll: isTable || params.has("all"),
  };
}

/** Undefined without words: then there is nothing to search. */
export function searchPath({ question: q, list, isAll }: Asked): string | undefined {
  if (!q) return undefined;
  return `/search?${new URLSearchParams({ q, ...(list && { kind: list.kinds.join(",") }), most: `${isAll ? most : first}` })}`;
}
