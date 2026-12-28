import { nameOfYield } from "@/game/helpsWith";
import type { YieldKind } from "@/game/types";
import styles from "./HelpsWith.module.css";

interface HelpsWithProps {
  kinds: YieldKind[];
  chosen?: YieldKind;
  /** Undefined: none of them any more. */
  onChoose: (kind: YieldKind | undefined) => void;
}

/** What a player is short of. */
export function HelpsWith({ kinds, chosen, onChoose }: HelpsWithProps) {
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
