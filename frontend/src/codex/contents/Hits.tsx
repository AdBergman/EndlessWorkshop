import { useEffect, useRef, type RefObject } from "react";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import { buildingIcon } from "@/game/buildingIcons";
import { Emblem } from "@/game/Emblem";
import type { SearchAnswer } from "@/game/types";
import { Waiting } from "@/game/Waiting";
import { DataTable, type Column } from "@/parts/DataTable";
import { Key } from "@/parts/Key";
import { RowName } from "@/parts/RowName";
import { useMarks } from "@/parts/useMarks";
import { names } from "@/parts/walkNames";
import { nameOfPlace, type Found } from "@/search/found";
import { thingIcon } from "../thingIcon";
import { most } from "./asked";
import type { SearchHits } from "./useHits";
import { useOpensFirst } from "./useOpensFirst";
import styles from "./Hits.module.css";

interface HitsProps {
  hits: SearchHits;
  question: string;
  /** Only these were searched: "Units". */
  list?: string;
  /** Somebody has pressed Enter after these words. */
  opensFirst: boolean;
  onAll: () => void;
}

/** What a search finds, the best first. Every row leads to where the thing stands on the site. */
export function Hits({ hits: { answer, found, path, hasFailed, isOld }, question, list, opensFirst, onAll }: HitsProps) {
  const table = useRef<HTMLDivElement>(null);
  const from = useWhereFrom();
  const showAll = useShowAll(table, found?.rows.length ?? 0, onAll);
  useOpensFirst(table, opensFirst && !isOld);
  useMarks(table, answer?.q ?? "");

  if (hasFailed || !answer || !found) return path && <Waiting path={path} of="search" />;
  const columns: Column<Found>[] = [
    {
      id: "name",
      title: "Name",
      cell: ({ key, name, address, thing, icon, byKey }) => (
        <RowName
          name={name}
          icon={icon ? { src: thingIcon(key) ?? buildingIcon({ key }) ?? icon } : undefined}
          note={byKey && <Key of={key} />}
          link={{ to: address, state: thing && ({ thing, from } satisfies StepToThing) }}
        />
      ),
      wraps: 200,
    },
    { id: "kind", title: "What it is", place: "text", wraps: 180, cell: (row) => <WhatItIs found={row} /> },
    {
      id: "line",
      title: "What it says",
      place: "text",
      wraps: 260,
      cell: ({ line, from }) => (
        <>
          {line && <p>{line}</p>}
          {from && <p className="muted">{from}</p>}
        </>
      ),
    },
  ];
  return (
    <div ref={table} aria-busy={isOld} className={styles.hits}>
      <DataTable label="Found" columns={columns} rows={found.rows} rowKey={({ key }) => key} hasKeys empty={nothingFound(question, list)} />
      {answer.all > answer.hits.length && <Rest answer={answer} pages={found.all - answer.all} onAll={showAll} />}
    </div>
  );
}

const nothingFound = (q: string, list?: string) =>
  list
    ? `Nothing in ${list} is called “${q}”, and nothing says it.`
    : `Nothing in the game is called “${q}”, and nothing says it. Try a shorter word.`;

const WhatItIs = ({ found: { kind, faction, place, points } }: { found: Found }) => (
  <>
    <div>{kind}</div>
    {faction && (
      <div>
        <Emblem faction={faction} />
        {faction.name}
      </div>
    )}
    {place && <div className="muted">{nameOfPlace(place)}</div>}
    {points !== undefined && <div className="muted">{`${points}`.replace("-", "−")} points in a faction of your own</div>}
  </>
);

/** With all of them there the button is gone, and whoever pressed it goes on at the first row that came. */
function useShowAll(table: RefObject<HTMLElement | null>, count: number, onAll: () => void) {
  const shown = useRef<number>(undefined);
  useEffect(() => {
    if (shown.current === undefined || count <= shown.current) return;
    table.current?.querySelectorAll<HTMLElement>(names)[shown.current]?.focus({ preventScroll: true });
    shown.current = undefined;
  }, [table, count]);
  return () => {
    shown.current = count;
    onAll();
  };
}

interface RestProps {
  answer: SearchAnswer;
  /** How many pages of the site stand above the hits. */
  pages: number;
  onAll: () => void;
}

function Rest({ answer: { all, hits }, pages, onAll }: RestProps) {
  if (hits.length < most) return <button onClick={onAll}>Show {Math.min(all, most) - hits.length} more</button>;
  return (
    <p className="muted">
      These are the best {most + pages} of {all + pages}. With a kind or another word there are fewer.
    </p>
  );
}
