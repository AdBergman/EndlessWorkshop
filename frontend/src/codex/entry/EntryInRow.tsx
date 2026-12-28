import { Link } from "react-router-dom";
import { entryAddress } from "@/app/addresses";
import { useWhereFrom, type StepToThing } from "@/app/whereFrom";
import type { ThingAnswer } from "@/game/codexTypes";
import { useExtraOrFailure } from "@/game/load";
import type { Ref } from "@/game/types";
import { Waiting } from "@/game/Waiting";
import { ForModders } from "@/parts/Opened";
import { Lore, WhatBelongsToIt, WhatItDoes, WhatItSays } from "./Entry";
import { RowAbove } from "./rowAbove";
import { kindLine } from "./words";
import styles from "./EntryInRow.module.css";

interface EntryInRowProps {
  thing: Ref;
  /** The name of the list, for the way back from the page of the thing. */
  list?: string;
  /** What stands in its row. Undefined: the row is not there, because a filter or a fold hides it, or a link has named something else. */
  above?: { names: Ref[]; saysLines: boolean; saysNever?: boolean };
}

/** Under its row: what the Codex says of a thing besides, in the two places of an opened row. */
export function EntryInRow({ thing: ref, list, above }: EntryInRowProps) {
  const path = `/things/${encodeURIComponent(ref.key)}`;
  const { answer: thing } = useExtraOrFailure<ThingAnswer>(path);
  const here = useWhereFrom();
  const from = { ...here, name: list ?? here.name };
  const { names = [], saysLines = false, saysNever = false } = above ?? {};
  return (
    <RowAbove value={{ names: new Set(names.map(({ key }) => key)), saysLines, saysNever }}>
      <div className={styles.place}>
        {!above && <h2 className={styles.name}>{ref.name}</h2>}
        {thing ? (
          <>
            <WhatItSays thing={thing} />
            <WhatItDoes thing={thing} />
            <Lore thing={thing} />
          </>
        ) : (
          <Waiting path={path} of="entry" />
        )}
      </div>
      <div className={styles.place}>
        {thing && !above && <p className="muted">{kindLine(thing)}</p>}
        {thing && <WhatBelongsToIt thing={thing} />}
        <p className={styles.page}>
          <Link to={entryAddress(ref)} state={{ thing: ref, from } satisfies StepToThing}>
            The page of {ref.name}
          </Link>
        </p>
        <ForModders thing={thing ?? { ref }} />
      </div>
    </RowAbove>
  );
}
