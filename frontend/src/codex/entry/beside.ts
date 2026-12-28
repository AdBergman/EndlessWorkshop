import { useMemo } from "react";
import { entryAddress } from "@/app/addresses";
import { sectionAt } from "@/app/sections";
import type { WhereFrom } from "@/app/whereFrom";
import type { EffectsAnswer, WordsAnswer } from "@/game/codexTypes";
import { oneOf } from "@/game/kinds";
import { useExtraOrFailure } from "@/game/load";
import { useMyGame } from "@/game/myGame";
import type { Named } from "@/game/named";
import type { Ref, SearchAnswer } from "@/game/types";
import { allFound } from "@/search/found";
import { askedFor, searchPath } from "../contents/asked";
import { filtersOf, found, inGroups } from "../effects/effectList";
import { useRowsOf, type CodexList } from "../lists";
import { findWords, withItsNoun } from "../words/wordList";

/** The names beside an entry, to be read one after the other. */
export interface Beside {
  /** "Traits", and of a search "24 found". */
  title: string;
  /** Undefined while they are on the way. */
  rows?: RowBeside[];
}

export interface RowBeside {
  key: string;
  name: string;
  address: string;
  /** Not of a page of the site. */
  thing?: Ref;
  negative?: true;
  /** What it is, where several kinds stand in the list. */
  kind?: string;
}

interface FoundRows {
  rows: RowBeside[];
  /** With those that the server has found and not sent. */
  all: number;
}

/** What a page of the Codex has found, or left over with its filters. */
interface Search {
  path: string;
  rowsOf: (answer: unknown) => FoundRows;
}

const searching = <Data>(path: string, rowsOf: (answer: Data) => FoundRows): Search => ({ path, rowsOf: (answer) => rowsOf(answer as Data) });

/**
 * What a reader has searched for stays beside the entry, as the page has it that the entry was opened from. The address of that page is
 * a part of the step, so a reload and Back keep it. Without a search it is the list that the entry stands in.
 */
export function useBeside(list: CodexList | undefined, from: WhereFrom | undefined): Beside | undefined {
  const address = from?.address;
  const [{ faction: mine }] = useMyGame();
  const search = useMemo(() => searchAt(address, mine), [address, mine]);
  const { answer, hasFailed } = useExtraOrFailure(search?.path);
  const result = useMemo(() => (answer === undefined ? undefined : search?.rowsOf(answer)), [answer, search]);
  const isSearch = search !== undefined && !hasFailed;
  const ofList = useRowsOf(isSearch ? undefined : list);
  const rowsOfList = useMemo(() => ofList?.map(({ ref, negative }) => rowOf(ref, { negative })), [ofList]);
  if (isSearch) return { title: result ? titleOf(result) : "Found", rows: result?.rows };
  return list && { title: list.name, rows: rowsOfList };
}

/** A Unit opens on its own page, away from this list. */
function otherSection(address: string): string | undefined {
  const name = sectionAt({ pathname: address.split("?")[0] })?.name;
  return name === "Codex" ? undefined : name && `in ${name} ›`;
}

const titleOf = ({ rows, all }: FoundRows) => (all > rows.length ? `The best ${rows.length} of ${all}` : `${all} found`);

const rowOf = (thing: Ref, more?: Pick<RowBeside, "negative" | "kind">): RowBeside => ({
  key: thing.key,
  name: thing.name,
  address: entryAddress(thing),
  thing,
  ...more,
});

function searchAt(address = "", mine?: Named): Search | undefined {
  const [path, query] = address.split("?");
  const params = new URLSearchParams(query);
  const view = path === "/codex" && params.get("view");
  if (view === "contents") return hitsOf(params, mine);
  if (view === "effects") return effectsOf(params);
  return view === "words" ? wordsOf(params) : undefined;
}

function hitsOf(params: URLSearchParams, mine?: Named): Search | undefined {
  const asked = askedFor(params);
  const path = searchPath(asked);
  if (!asked.question || !path) return undefined;
  return searching<SearchAnswer>(path, (answer) => {
    const { rows, all } = allFound(answer, mine, !!asked.list);
    const beside = rows.map(({ key, name, address, thing, kind, faction }) => ({
      key,
      name,
      address,
      thing,
      kind: [kind, faction?.name, otherSection(address)].filter(Boolean).join(" · "),
    }));
    return { rows: beside, all };
  });
}

function effectsOf(params: URLSearchParams): Search | undefined {
  const filters = filtersOf(params);
  const { question, does, who, isNegative } = filters;
  // Abilities alone or statuses alone are a list, and no search.
  if (!question && !does && !who && !isNegative) return undefined;
  return searching<EffectsAnswer>("/effects", ({ effects }) => {
    const rows = inGroups(found(effects, filters).found).flatMap((group) => group.rows);
    return allOf(rows.map(({ ref, negative }) => rowOf(ref, { negative, kind: filters.kind ? undefined : oneOf(ref.kind) })));
  });
}

function wordsOf(params: URLSearchParams): Search | undefined {
  const question = params.get("q")?.trim();
  if (!question) return undefined;
  return searching<WordsAnswer>("/words", ({ words }) =>
    allOf(findWords(withItsNoun(question, words), words).flatMap((row) => ("ref" in row ? rowOf(row.ref) : []))),
  );
}

const allOf = (rows: RowBeside[]): FoundRows => ({ rows, all: rows.length });
