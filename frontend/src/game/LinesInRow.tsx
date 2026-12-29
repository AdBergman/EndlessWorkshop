import type { ReactNode } from "react";
import { InVain, neverHappens, RightLine } from "./GameText";
import { helpOf } from "./helpsWith";
import { promisedInVain, ruledOut } from "./never";
import { linesIn, type JoinedLine } from "./joinedLines";
import type { EffectLine, YieldKind } from "./types";
import { textInWords, withMinus } from "./words";
import styles from "./LinesInRow.module.css";

interface LinesInRowProps {
  effects: JoinedLine[];
  /** What its tooltip says and no battle ever does. */
  never?: EffectLine[];
  /** What the player is short of. */
  helps?: YieldKind;
  /** The line in the words of the table. */
  asWritten?: (line: EffectLine) => EffectLine;
  /** Before the first of them. */
  before?: ReactNode;
}

const lookOf = (line: JoinedLine, helps: YieldKind | undefined) =>
  linesIn(line).some((one) => helpOf(one, helps) === "gives") ? styles.helps : undefined;

/** One value for each, for who takes the table along. */
const eachInWords = ({ each }: JoinedLine) => each?.map(({ text }) => withMinus(textInWords(text))).join("; ");

/** What a thing does, in the cell of a table: one fact a line. The right amount stands there without the wrong one. */
export function LinesInRow({ effects, never, helps, asWritten = (line) => line, before }: LinesInRowProps) {
  const impossible = ruledOut(never);
  const inVain = promisedInVain(never);
  return (
    <>
      {effects.map((line, index) => (
        // A line under a condition, "When defending:", stands under it.
        <div key={index} className={line.under ? styles.under : undefined} data-each={eachInWords(line)}>
          <span className={lookOf(line, helps)}>
            {index === 0 && before}
            <RightLine line={asWritten(line)} />
          </span>
        </div>
      ))}
      {impossible.length > 0 && (
        <div className="muted">
          {neverHappens}: <LinesInRow effects={impossible} />
        </div>
      )}
      {inVain.length > 0 && (
        <div className="muted">
          <InVain lines={inVain} />
        </div>
      )}
    </>
  );
}
