import { ranks, type RowLine } from "@/game/buildings/linesOf";

interface RowLinesProps {
  lines: RowLine[];
  /** Somebody asks what helps with a yield, so the other lines stand back. */
  isAsked?: boolean;
  /** Instead of lines, when there are none. */
  nothing: string;
}

/** What a building gives, one fact a line. */
export function RowLines({ lines, isAsked, nothing }: RowLinesProps) {
  if (lines.length === 0) return <span className="muted">{nothing}</span>;
  // What was asked for is found at the top of every row.
  const inOrder = isAsked ? lines.toSorted((a, b) => a.rank - b.rank) : lines;
  return inOrder.map(({ content, rank }, index) => (
    <div key={index} className={isAsked && rank > ranks.saves ? "muted" : undefined}>
      {content}
    </div>
  ));
}
