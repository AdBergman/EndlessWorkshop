import { useState } from "react";
import { allOf } from "@/game/words";
import { LineChart, type ChartLine } from "@/parts/LineChart";
import { isSilent, valueInWords } from "./chartLines";
import styles from "./ReportPage.module.css";

/** Which turns there are, and where the reader is. */
export interface TurnProps {
  first: number;
  last: number;
  turn: number;
  onTurn: (turn: number) => void;
}

interface TurnLinesProps extends TurnProps {
  /** "Score". */
  title: string;
  lines: ChartLine[];
  hidden: string[];
  onHide: (ids: string[]) => void;
  /** Why a line has no value there. */
  words?: (line: ChartLine, turn: number) => string | undefined;
  /** What the reader points at somewhere else on the page. */
  strong?: string;
  isLow?: true;
}

/** Lines over the turns of the game, or what to say when the report has none of the numbers. */
export function TurnLines({ first, last, turn, onTurn, title, lines, words, strong, ...rest }: TurnLinesProps) {
  const [pointedAt, setPointedAt] = useState<string>();
  const silent = lines.filter(isSilent);
  if (silent.length === lines.length) return <p>The report has no numbers for {title}.</p>;
  return (
    <>
      <LineChart
        {...rest}
        label={`${title}, turn ${first} to ${last}. The slider goes through the turns, and the names at the lines have the numbers.`}
        xName="Turn"
        lines={lines}
        from={first}
        to={last}
        at={turn}
        onAt={onTurn}
        words={(line, at) => words?.(line, at) ?? valueInWords(line, at)}
        strong={pointedAt ?? strong}
        onStrong={setPointedAt}
      />
      {silent.length > 0 && <p className={styles.silent}>The report has no numbers for {allOf(silent.map(({ name }) => name))}.</p>}
    </>
  );
}
