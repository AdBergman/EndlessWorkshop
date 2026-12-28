import { RightLine } from "@/game/GameText";
import type { EffectLine } from "@/game/types";
import styles from "./LinesInRow.module.css";

/** What a thing does, line after line in the cell of a table. The right amount stands there without the wrong one. */
export function LinesInRow({ effects }: { effects: EffectLine[] }) {
  return (
    <span className={styles.lines}>
      {effects.map((line, index) => (
        <span key={index}>
          {/* A line under a condition, "When defending:", goes on with its sentence. */}
          {index > 0 && (line.under && !effects[index - 1].under ? " " : <span className="muted"> · </span>)}
          <RightLine line={line} />
        </span>
      ))}
    </span>
  );
}
