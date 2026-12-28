import { InVain, neverHappens, RightLine } from "./GameText";
import { helpOf } from "./helpsWith";
import { promisedInVain, ruledOut } from "./never";
import type { EffectLine, YieldKind } from "./types";
import styles from "./LinesInRow.module.css";

interface LinesInRowProps {
  effects: EffectLine[];
  /** What its tooltip says and no battle ever does. */
  never?: EffectLine[];
  /** What the player is short of. */
  helps?: YieldKind;
  /** The line in the words of the table. */
  asWritten?: (line: EffectLine) => EffectLine;
}

function lookOf(line: EffectLine, helps: YieldKind | undefined): string | undefined {
  const help = helpOf(line, helps);
  if (help === "gives") return styles.helps;
  if (help === "saves") return styles.saves;
  return line.change?.how === "takes" ? styles.loss : undefined;
}

/** What a thing does, line after line in the cell of a table. The right amount stands there without the wrong one. */
export function LinesInRow({ effects, never, helps, asWritten = (line) => line }: LinesInRowProps) {
  const impossible = ruledOut(never);
  const inVain = promisedInVain(never);
  return (
    <span className={styles.lines}>
      {effects.map((line, index) => (
        <span key={index}>
          {/* A line under a condition, "When defending:", goes on with its sentence. */}
          {index > 0 && (line.under && !effects[index - 1].under ? " " : <span className="muted"> · </span>)}
          <span className={lookOf(line, helps)}>
            <RightLine line={asWritten(line)} />
          </span>
        </span>
      ))}
      {impossible.length > 0 && (
        <span className="muted">
          {effects.length > 0 && " · "}
          {neverHappens}: <LinesInRow effects={impossible} />
        </span>
      )}
      {inVain.length > 0 && (
        <span className="muted">
          {effects.length + impossible.length > 0 && " · "}
          <InVain lines={inVain} />
        </span>
      )}
    </span>
  );
}
