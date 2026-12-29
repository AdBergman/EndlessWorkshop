import { Fragment, type ReactNode } from "react";
import { ranks, type RowLine } from "@/game/buildings/linesOf";
import styles from "./columns.module.css";

interface RowLinesProps {
  lines: RowLine[];
  /** Somebody asks what helps with a yield, so the other lines stand back. */
  isAsked?: boolean;
  /** Where there are lines, but none for whom the page is for: "Nothing for the Tahuks". Absent: there are none for anybody. */
  nothing?: string;
}

/** What a building gives, one fact a line. What it gets from its neighbors stands behind one "Each" and one "Beside a". */
export function RowLines({ lines, isAsked, nothing }: RowLinesProps) {
  if (lines.length === 0) return nothing ? <span className="muted">{nothing}</span> : <span className={`muted ${styles.onlyWide}`}>–</span>;
  // What was asked for is found at the top of every row.
  const inOrder = isAsked ? lines.toSorted((a, b) => a.rank - b.rank) : lines;
  const lookOf = ({ rank }: RowLine) => (isAsked && rank > ranks.saves ? "muted" : undefined);
  const line = (its: RowLine, index: number, words: ReactNode = its.content) => (
    <div key={index} className={lookOf(its)}>
      {words}
    </div>
  );
  const own = inOrder.filter(({ beside }) => !beside);
  const byLabel = Map.groupBy(
    inOrder.filter(({ beside }) => beside),
    ({ beside }) => beside!.label,
  );
  const fromNeighbors = byLabel.size > 0 && (
    <dl key="beside" className={styles.beside}>
      {[...byLabel].map(([label, some]) => (
        <Fragment key={label}>
          <dt>{label}</dt>
          <dd>{some.map((its, index) => line(its, index, its.beside!.content))}</dd>
        </Fragment>
      ))}
    </dl>
  );
  const ownLines = own.map((its, index) => line(its, index));
  return inOrder[0].beside ? [fromNeighbors, ...ownLines] : [...ownLines, fromNeighbors];
}
