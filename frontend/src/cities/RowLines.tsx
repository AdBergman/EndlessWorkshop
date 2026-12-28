import type { ReactNode } from "react";
import styles from "./RowLines.module.css";

/** A row has room for so many lines. The inspector has all of them. */
const mostLines = 3;

export interface RowLine {
  content: ReactNode;
  /** The lower, the earlier it stands in its row. */
  rank: number;
}

interface RowLinesProps {
  /** Whose lines they are. */
  name: string;
  lines: RowLine[];
  /** Instead of lines, when there are none. */
  nothing: string;
  onOpen: () => void;
}

/** What helps first, then the lines with a number. */
export function RowLines({ name, lines, nothing, onOpen }: RowLinesProps) {
  if (lines.length === 0) return <span className="muted">{nothing}</span>;
  const more = lines.length - mostLines;
  return (
    <div className={styles.lines}>
      {lines
        .toSorted((a, b) => a.rank - b.rank)
        .slice(0, mostLines)
        .map(({ content }, index) => (
          <span key={index}>
            {index > 0 && <span className="muted"> · </span>}
            {content}
          </span>
        ))}
      {more > 0 && (
        <>
          {" "}
          <button aria-label={`and ${more} more of ${name}`} onClick={onOpen}>
            and {more} more
          </button>
        </>
      )}
    </div>
  );
}
