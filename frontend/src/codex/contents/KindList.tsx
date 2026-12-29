import { useMemo, useRef, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
import { AboutAmounts } from "@/game/AboutAmounts";
import type { KindAnswer, KindRow } from "@/game/codexTypes";
import { allOfKind, oneOf } from "@/game/kinds";
import { EffectLines } from "@/game/GameText";
import { useExtraOrFailure } from "@/game/load";
import { NothingFound } from "@/game/NothingFound";
import { Opened } from "@/game/Opened";
import { TakeAlong } from "@/game/TakeAlong";
import type { Ref } from "@/game/types";
import { Waiting } from "@/game/Waiting";
import { WithoutRow } from "@/game/WithoutRow";
import { countOf } from "@/parts/countOf";
import { DataTable } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Notes } from "@/parts/HowItWorks";
import { sorted, sortingFrom } from "@/parts/sorted";
import { useMarks } from "@/parts/useMarks";
import { useOpened } from "@/parts/useOpened";
import { CodexFrame } from "../CodexFrame";
import { EntryInRow } from "../entry/EntryInRow";
import { useEntryLink } from "../entry/useEntryLink";
import type { CodexList } from "../lists";
import { kindColumns } from "./kindColumns";
import { kindFilters, noKindFilters, passesAll } from "./kindFilters";
import { sharedLines } from "./sharedLines";
import type { SearchHits } from "./useHits";
import { useOpensFirst } from "./useOpensFirst";
import styles from "./Hits.module.css";

interface KindListProps {
  frame: Pick<ComponentProps<typeof CodexFrame>, "title" | "nav" | "box">;
  list: CodexList;
  question: string;
  hits: SearchHits;
  opensFirst: boolean;
}

const nothingYet: KindRow[] = [];
/** So many names the row has at most of what a thing brings: KindRow.java. */
const mostBrought = 3;

/** All of a kind that has no page of its own, such as the traits: what each does and where it comes from, and the rest under its row. */
export function KindList({ frame, list, question, hits, opensFirst }: KindListProps) {
  const { params, adjust, filterBy } = useAddress();
  const { answer } = useExtraOrFailure<KindAnswer>(list.path);
  const rows = answer?.rows ?? nothingYet;
  const table = useRef<HTMLDivElement>(null);
  const found = useMemo(() => (question && hits.answer ? inOrderOf(hits.answer.hits, rows) : rows), [question, hits.answer, rows]);
  const byKey = new Set(question ? hits.answer?.hits.flatMap((hit) => (hit.byKey ? hit.ref.key : [])) : []);
  const opened = useOpened(answer && rows);
  const { shown, gone } = opened;
  const isWaiting = question !== "" && hits.isOld;
  useOpensFirst(table, opensFirst && !isWaiting && !!answer);
  useMarks(table, question);

  const listName = question ? `“${question}”` : frame.title;
  const linkTo = useEntryLink(listName);
  const shared = useMemo(() => sharedLines(rows), [rows]);
  const columns = kindColumns({ rows, shared, onOpen: ({ ref }) => opened.open(ref.key), linkTo, byKey });
  const sorting = sortingFrom(params.get("sort"));
  const left = sorted(found.filter((row) => passesAll(row, params)), columns, sorting);
  // The rows know their kinds. "Opinion modifiers" are statuses, and all of one list.
  const kinds = list.kinds.length > 1 ? list.kinds.filter((kind) => rows.some(({ ref }) => ref.kind === kind)) : [];
  const groups = kinds
    .map((kind) => ({ kind, rows: left.filter(({ ref }) => ref.kind === kind) }))
    .filter((group) => group.rows.length > 0)
    .map(({ kind, rows }) => ({ id: kind, heading: <GroupHeading title={allOfKind(kind)} amount={rows.length} />, rows }));

  const empty = (): ReactNode => {
    if (!answer) return <Waiting path={list.path} of={frame.title.toLowerCase()} />;
    if (hits.hasFailed && hits.path) return <Waiting path={hits.path} of="search" />;
    if (isWaiting) return "Searching";
    const isHidden = found.length > 0;
    return <NothingFound question={question} onWithoutFilters={isHidden ? () => filterBy(noKindFilters) : undefined} />;
  };
  const shownRows = hits.hasFailed ? nothingYet : left;
  /** "traits". */
  const things = (list.kinds.length > 1 ? list.name : allOfKind(list.kinds[0])).toLowerCase();
  return (
    <CodexFrame
      {...frame}
      title={answer ? countOf(shownRows.length, rows.length, things) : frame.title}
      filters={kindFilters(rows, found, params)}
      isWaiting={!answer || isWaiting}
      onReset={() => filterBy(noKindFilters)}
      whole={<TakeAlong name={frame.title.toLowerCase().replace(/\W+/g, "-")} table={frame.title} />}
    >
      <div ref={table} aria-busy={isWaiting} className={styles.hits}>
        {shared.length > 0 && (
          <div className={styles.shared}>
            <span className="muted">Every {oneOf(list.kinds[0]).toLowerCase()} also has:</span>
            <EffectLines effects={shared} />
          </div>
        )}
        <DataTable
          label={frame.title}
          columns={columns}
          rows={shownRows}
          groups={groups.length > 1 && !hits.hasFailed ? groups : undefined}
          rowKey={({ ref }) => ref.key}
          hasKeys
          sorting={sorting}
          onSort={(sort) => adjust({ sort })}
          openKey={shown?.ref.key}
          opened={
            <Opened kind={shown ? oneOf(shown.ref.kind) : "Entry"} opened={opened} inPlaces={2}>
              {shown && (
                <EntryInRow
                  key={shown.ref.key}
                  thing={shown.ref}
                  list={listName}
                  above={left.includes(shown) ? { names: namesIn(shown), lines: shared } : undefined}
                />
              )}
              {gone && <WithoutRow key={gone} thing={gone} />}
            </Opened>
          }
          empty={empty()}
        />
        {rows.some(({ points }) => points !== undefined) && (
          <Notes>
            <p>
              Points: the cost in a <Link to="/factions?view=custom">custom faction</Link>. A trait below zero gives points.
            </p>
          </Notes>
        )}
        <AboutAmounts things={rows} />
      </div>
    </CodexFrame>
  );
}

/** With "and 12 more" the row has not named them all, and then the details name every one. */
function namesIn({ faction, from = [], more, brings = [] }: KindRow): Ref[] {
  return [...(faction ? [faction] : []), ...(more ? [] : from), ...(brings.length < mostBrought ? brings : [])];
}

/** The server knows which words mean which thing, and what fits best. */
function inOrderOf(hits: { ref: { key: string } }[], rows: KindRow[]): KindRow[] {
  const places = new Map(hits.map(({ ref }, index) => [ref.key, index]));
  return rows.filter(({ ref }) => places.has(ref.key)).toSorted((a, b) => places.get(a.ref.key)! - places.get(b.ref.key)!);
}
