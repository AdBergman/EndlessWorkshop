import { FactionDot } from "./FactionDot";
import type { Named } from "./named";
import type { Ref } from "./types";
import styles from "./NameAndDot.module.css";

interface NameAndDotProps {
  thing: { ref: Ref; onlyFor: Ref[] };
  /** Shows the colour of a faction that alone has it. */
  dot: boolean;
  onOpen: (thing: Named) => void;
}

/** The name in a row, which opens the details. */
export function NameAndDot({ thing, dot, onOpen }: NameAndDotProps) {
  const only = dot && thing.onlyFor.length === 1 ? thing.onlyFor[0] : undefined;
  return (
    <span className={styles.name}>
      <button id={`name-${thing.ref.key}`} data-opens onClick={() => onOpen(thing.ref)}>{thing.ref.name}</button>
      {only && (
        <span role="img" aria-label={`Only ${only.name}`} title={`Only ${only.name}`}>
          <FactionDot faction={only} />
        </span>
      )}
    </span>
  );
}
