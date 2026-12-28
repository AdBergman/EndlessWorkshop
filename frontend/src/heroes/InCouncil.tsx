import { isHelping } from "@/game/helpsWith";
import type { CouncilorEffect } from "@/game/heroTypes";
import { LinesInRow } from "@/game/LinesInRow";
import type { FoundIn } from "@/game/sentences";
import type { YieldKind } from "@/game/types";
import styles from "./columns.module.css";

/** More lines of a Councilor than this are cut short, or one row would be as high as three. */
const mostLines = 4;

interface InCouncilProps {
  councilor: CouncilorEffect;
  foundIn: FoundIn[];
  helps?: YieldKind;
}

/** The kind of Councilor and what it gives, short enough for a row. */
export function InCouncil({ councilor: { ref, seat, effects }, foundIn, helps }: InCouncilProps) {
  // What was searched or asked for stands in the row, also in a long one.
  const found = foundIn.find((one) => one.ref.key === ref.key)?.lines ?? [];
  const shown =
    effects.length > mostLines ? effects.filter((line, index) => index < 2 || found.includes(line) || isHelping(line.text, helps)) : effects;
  const others = effects.length - shown.length;
  return (
    <div className={`${styles.words} ${styles.council}`}>
      <span className={styles.seat}>{seat}</span> <LinesInRow effects={shown} helps={helps} />
      {others > 0 && <span className="muted"> and {others} more</span>}
    </div>
  );
}
