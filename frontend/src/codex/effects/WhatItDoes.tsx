import type { EffectRow } from "@/game/codexTypes";
import { EffectLines } from "@/game/GameText";
import { SaysNothing } from "../SaysNothing";
import { howLong, linesOf, whoInWords } from "./effectList";
import styles from "./WhatItDoes.module.css";

/** Whether it is bad, and how long it stays. */
export function UnderName({ row }: { row: EffectRow }) {
  const long = howLong(row);
  if (!row.negative && !long) return null;
  return (
    <small className={styles.under}>
      {row.negative && <span className={styles.negative}>Negative</span>}
      {row.negative && long && " · "}
      {long}
    </small>
  );
}

export function WhatItDoes({ row }: { row: EffectRow }) {
  const lines = linesOf(row);
  if (lines.length === 0 && !row.never) return <SaysNothing onlyADraft={row.onlyADraft} />;
  return <EffectLines effects={lines} never={row.never} />;
}

/** Under the title of its column. Where that is not seen, words without a number need it. */
export function WhoBringsIt({ row }: { row: EffectRow }) {
  const who = whoInWords(row);
  return (
    <>
      {!who[0].count && <b className={styles.title}>Who has or brings it:</b>}
      {who.map(({ count, words }) => (
        <span key={words}>
          {count && <strong>{count}</strong>} {words}
        </span>
      ))}
    </>
  );
}
