import { isKind } from "@/game/kinds";
import type { SearchAnswer } from "@/game/types";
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
  /** Of the traits only those that a player's own faction can have. */
  isForOwn: boolean;
}

export function askedFor(params: URLSearchParams): Asked {
  const typed = (params.get("q") ?? "").trim();
  const kind = params.get("kind");
  const list = isKind(kind) ? listOfKind(kind) : undefined;
  return {
    question: typed.length < fewestLetters ? "" : typed,
    list,
    isAll: params.has("all"),
    isForOwn: list?.kinds[0] === "trait" && params.has("own"),
  };
}

/** Undefined between two letters: then there can be neither words nor a kind to ask for. */
export function searchPath({ question: q, list, isAll, isForOwn }: Asked): string | undefined {
  if (!q && !list) return undefined;
  const count = q && !isAll && !isForOwn ? first : most;
  return `/search?${new URLSearchParams({ ...(q && { q }), ...(list && { kind: list.kinds.join(",") }), most: `${count}` })}`;
}

/** The server does not know which traits a reader wants to leave out. */
export function answerTo({ isForOwn }: Asked, whole: SearchAnswer): SearchAnswer {
  if (!isForOwn) return whole;
  const hits = whole.hits.filter(({ points }) => points !== undefined);
  return { ...whole, hits, all: hits.length };
}
