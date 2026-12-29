import { Lines } from "@/game/buildings/Lines";
import { ranks, type RowLine } from "@/game/buildings/linesOf";
import styles from "./columns.module.css";

interface RowLinesProps {
  lines: RowLine[];
  /** Somebody asks what helps with a yield, so the other lines stand back. */
  isAsked?: boolean;
  /** Where there are lines, but none for whom the page is for: "Nothing for the Tahuks". Absent: there are none for anybody. */
  nothing?: string;
}

/** What a building gives. What was asked for is found at the top of every row. */
export function RowLines({ lines, isAsked, nothing }: RowLinesProps) {
  if (lines.length === 0) return nothing ? <span className="muted">{nothing}</span> : <span className={`muted ${styles.onlyWide}`}>–</span>;
  if (!isAsked) return <Lines lines={lines} />;
  return <Lines lines={lines.toSorted((a, b) => a.rank - b.rank)} classOf={({ rank }) => (rank > ranks.saves ? "muted" : undefined)} />;
}
