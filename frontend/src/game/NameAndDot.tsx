import { RowButton } from "@/parts/RowButton";
import { phone, useMedia } from "@/parts/useMedia";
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

/** The name in a row, which opens the details. A finger cannot point at the dot, so a phone has its words under the name. */
export function NameAndDot({ thing, dot, onOpen }: NameAndDotProps) {
  const only = dot && thing.onlyFor.length === 1 ? thing.onlyFor[0] : undefined;
  const onPhone = useMedia(phone);
  return (
    <>
      <span className={styles.name}>
        <RowButton id={`name-${thing.ref.key}`} onClick={() => onOpen(thing.ref)}>{thing.ref.name}</RowButton>
        {only && !onPhone && <FactionDot faction={only} says={`Only ${only.name}`} />}
      </span>
      {only && onPhone && (
        <small className={styles.only}>
          <FactionDot faction={only} />
          Only {only.name}
        </small>
      )}
    </>
  );
}
