import { nameOfYield } from "./helpsWith";
import styles from "./HelpsWithButtons.module.css";
import type { YieldKind } from "./types";

interface HelpsWithButtonsProps {
  kinds: YieldKind[];
  chosen?: YieldKind;
  /** Undefined: none of them any more. */
  onChoose: (kind: YieldKind | undefined) => void;
}

/** What a player is short of. */
export function HelpsWithButtons({ kinds, chosen, onChoose }: HelpsWithButtonsProps) {
  return (
    <div role="group" aria-label="Helps with" className={styles.group}>
      <span aria-hidden="true">Helps with</span>
      {kinds.map((kind) => (
        <button key={kind} aria-pressed={kind === chosen} onClick={() => onChoose(kind === chosen ? undefined : kind)}>
          {nameOfYield(kind)}
        </button>
      ))}
    </div>
  );
}
