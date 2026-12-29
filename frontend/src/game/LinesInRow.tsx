import { InVain, neverHappens, RightLine } from "./GameText";
import { helpOf } from "./helpsWith";
import { promisedInVain, ruledOut } from "./never";
import type { JoinedLine } from "./joinedLines";
import type { EffectLine, YieldKind } from "./types";
import styles from "./LinesInRow.module.css";

interface LinesInRowProps {
  effects: JoinedLine[];
  /** What its tooltip says and no battle ever does. */
  never?: EffectLine[];
  /** What the player is short of. */
  helps?: YieldKind;
  /** The line in the words of the table. */
  asWritten?: (line: EffectLine) => EffectLine;
}

function lookOf(line: EffectLine, helps: YieldKind | undefined): string | undefined {
  const help = helpOf(line, helps);
  return help === "gives" ? styles.helps : undefined;
}

/** What a thing does, in the cell of a table: one fact a line. The right amount stands there without the wrong one. */
export function LinesInRow({ effects, never, helps, asWritten = (line) => line }: LinesInRowProps) {
  const impossible = ruledOut(never);
  const inVain = promisedInVain(never);
  return (
    <>
      {effects.map((line, index) => (
        // A line under a condition, "When defending:", stands under it.
        <div key={index} className={line.under ? styles.under : undefined} data-each={line.each?.join("; ")}>
          <span className={lookOf(line, helps)}>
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
