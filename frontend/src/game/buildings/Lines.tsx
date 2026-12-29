import { Fragment, type ReactNode } from "react";
import type { RowLine } from "./linesOf";
import styles from "./lines.module.css";

interface LinesProps {
  lines: RowLine[];
  /** For a line that stands back. */
  classOf?: (line: RowLine) => string | undefined;
}

/** What a building gives, one fact a line. What it gets from its neighbors stands behind one "Each" and one "Beside a". */
export function Lines({ lines, classOf }: LinesProps) {
  const line = (its: RowLine, index: number, words: ReactNode = its.content) => (
    <div key={index} className={classOf?.(its)}>
      {words}
    </div>
  );
  const [first] = lines;
  const own = lines.filter(({ beside }) => !beside).map((its, index) => line(its, index));
  const byLabel = Map.groupBy(
    lines.filter(({ beside }) => beside),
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
  return first?.beside ? [fromNeighbors, ...own] : [...own, fromNeighbors];
}
