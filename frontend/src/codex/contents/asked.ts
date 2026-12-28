import { isKind } from "@/game/kinds";
import { listOfKind, type CodexList } from "../lists";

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
  /** Also those after the first hundred. */
  isAll: boolean;
}

export function askedFor(params: URLSearchParams): Asked {
  const typed = (params.get("q") ?? "").trim();
  const kind = params.get("kind");
  const list = isKind(kind) ? listOfKind(kind) : undefined;
  return {
    question: typed.length < fewestLetters ? "" : typed,
    list,
    isAll: params.has("all"),
  };
}

/** Undefined between two letters: then there can be neither words nor a kind to ask for. */
export function searchPath({ question: q, list, isAll }: Asked): string | undefined {
  if (!q && !list) return undefined;
  const count = q && !isAll ? first : most;
  return `/search?${new URLSearchParams({ ...(q && { q }), ...(list && { kind: list.kinds.join(",") }), most: `${count}` })}`;
}
