import { FactionDot } from "@/game/FactionDot";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import styles from "./NameAndDot.module.css";

interface NameAndDotProps {
  technology: Technology;
  /** Shows the colour of a faction that alone has it. */
  dot: boolean;
  onOpen: (technology: Named) => void;
}

/** The name, which opens the technology in the inspector. */
export function NameAndDot({ technology, dot, onOpen }: NameAndDotProps) {
  const only = dot && technology.onlyFor.length === 1 ? technology.onlyFor[0] : undefined;
  return (
    <span className={styles.name}>
      <button id={`name-${technology.ref.key}`} data-opens onClick={() => onOpen(technology.ref)}>
        {technology.ref.name}
      </button>
      {only && (
        <span role="img" aria-label={`Only ${only.name}`} title={`Only ${only.name}`}>
          <FactionDot faction={only} />
        </span>
      )}
    </span>
  );
}
