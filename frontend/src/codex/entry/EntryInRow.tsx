import { Link } from "react-router-dom";
import type { ThingAnswer } from "@/game/codexTypes";
import { useExtraOrFailure } from "@/game/load";
import { ForModders, ValuesInFiles } from "@/game/Opened";
import type { EffectLine, Ref, Text } from "@/game/types";
import { Waiting } from "@/game/Waiting";
import { Lore, WhatBelongsToIt, WhatItDoes, WhatItSays } from "./Entry";
import { RowAbove } from "./rowAbove";
import { useEntryLink } from "./useEntryLink";
import { kindLine } from "./words";
import styles from "./EntryInRow.module.css";

interface EntryInRowProps {
  thing: Ref;
  /** The name of the list, for the way back from the page of the thing. */
  list?: string;
  /** What stands in its row. Undefined: the row is not there, because a filter or a fold hides it, or a link has named something else. */
  above?: { names: Ref[]; saysNever?: boolean; rest?: Text; lines?: EffectLine[] };
}

/** Under its row: what the Codex says of a thing besides, in the two places of an opened row. */
export function EntryInRow({ thing: ref, list, above }: EntryInRowProps) {
  const path = `/things/${encodeURIComponent(ref.key)}`;
  const { answer: thing } = useExtraOrFailure<ThingAnswer>(path);
  const linkTo = useEntryLink(list);
  const { names = [], saysNever = false, rest, lines } = above ?? {};
  return (
    <RowAbove value={{ names: new Set(names.map(({ key }) => key)), saysLines: above !== undefined, saysNever, rest, lines }}>
      <div className={styles.place}>
        {!above && <h2 className={styles.name}>{ref.name}</h2>}
        {thing ? (
          <>
            <WhatItSays thing={thing} />
            <WhatItDoes thing={thing} />
            <Lore thing={thing} />
            <ValuesInFiles thing={thing} />
          </>
        ) : (
          <Waiting path={path} of="entry" />
        )}
      </div>
      <div className={styles.place}>
        {thing && !above && <p className="muted">{kindLine(thing)}</p>}
        {thing?.alsoCalled && <p className="muted">{thing.alsoCalled}</p>}
        {thing && <WhatBelongsToIt thing={thing} />}
        <p className={styles.page}>
          <Link {...linkTo(ref)}>Full entry</Link>
        </p>
        <ForModders thing={thing ?? { ref }} valuesAreApart />
      </div>
    </RowAbove>
  );
}
