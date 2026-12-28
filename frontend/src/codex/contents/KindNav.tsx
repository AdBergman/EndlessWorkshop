import { Link } from "react-router-dom";
import { contentsAddress } from "@/app/addresses";
import type { CodexAnswer } from "@/game/codexTypes";
import { useExtra } from "@/game/load";
import type { ListKind, SearchAnswer } from "@/game/types";
import { SideNav } from "@/parts/SideNav";
import { pagesFound } from "@/search/found";
import { listOfKind, type CodexList } from "../lists";
import { contents, listElsewhere, moreKinds } from "./contents";
import styles from "./KindNav.module.css";

interface KindNavProps {
  question: string;
  /** The list that is open. */
  list?: CodexList;
  answer?: SearchAnswer;
}

/** Every kind that the Codex has the list of, in the order of its contents. */
const kindsHere = [...contents.flatMap(({ rows }) => rows.flatMap(({ kinds }) => kinds?.[0] ?? [])), ...moreKinds].filter((kind) => !listElsewhere(kind));

/** What a search has found of each kind. Without a search: the other lists of the Codex. */
export function KindNav({ question, list, answer }: KindNavProps) {
  const all = useExtra<CodexAnswer>("/codex")?.kinds ?? [];
  const counts = new Map((question ? (answer?.kinds ?? []) : all).map(({ kind, count }) => [kind, count]));
  const countOf = ({ kinds }: CodexList) => kinds.reduce((sum, kind) => sum + (counts.get(kind) ?? 0), 0);
  const found = question ? listsOf([...counts.keys()]).toSorted((a, b) => countOf(b) - countOf(a)) : listsOf(kindsHere);
  // It stays in sight also when nothing of it has these words.
  const lists = list && !found.some(({ name }) => name === list.name) ? [...found, list] : found;
  const everything = [...counts.values()].reduce((sum, count) => sum + count, answer ? pagesFound(answer).length : 0);
  const rows = [
    ...(question ? [{ name: "Everything", kind: undefined, count: everything, isHere: !list }] : []),
    ...lists.map((one) => ({ name: one.name, kind: one.kinds[0], count: countOf(one), isHere: one.name === list?.name })),
  ];
  const here = rows.find(({ isHere }) => isHere);
  const content = (
    <nav aria-label="Kinds" className={styles.kinds}>
      <ul>
        {rows.map(({ name, kind, count, isHere }) => (
          <li key={name}>
            <Link to={contentsAddress({ q: question, kind })} aria-current={isHere ? "page" : undefined}>
              <span>{name}</span> <strong>{count || (question ? 0 : "")}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  return <SideNav lists={[{ id: "kinds", label: `${here?.name ?? "Kinds"} ${here?.count || ""}`, content }]} />;
}

/** Several kinds can stand in one list. */
function listsOf(kinds: ListKind[]): CodexList[] {
  const lists = new Map(kinds.map(listOfKind).map((list) => [list.name, list]));
  return [...lists.values()];
}
