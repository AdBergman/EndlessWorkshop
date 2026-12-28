import { RightLine } from "@/game/GameText";
import { helpOf, isHelping } from "@/game/helpsWith";
import type { EffectLine, YieldKind } from "@/game/types";
import styles from "./LinesInRow.module.css";

interface LinesInRowProps {
  effects: EffectLine[];
  /** What the player is short of. */
  helps?: YieldKind;
  /** The line in the words of the table. */
  asWritten?: (line: EffectLine) => EffectLine;
}

function lookOf({ text }: EffectLine, helps: YieldKind | undefined): string | undefined {
  if (isHelping(text, helps)) return styles.helps;
  return helpOf(text).takes.length > 0 ? styles.loss : undefined;
}

/** What a thing does, line after line in the cell of a table. The right amount stands there without the wrong one. */
export function LinesInRow({ effects, helps, asWritten = (line) => line }: LinesInRowProps) {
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
    </span>
  );
}
