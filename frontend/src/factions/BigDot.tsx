import { Emblem } from "@/game/Emblem";
import styles from "./BigDot.module.css";

/** The dot of a faction as its sign. The site has no picture of its own for all of them, and without one some would look unfinished. */
export function BigDot({ faction }: { faction: { key: string } }) {
  return (
    <span className={styles.sign}>
      <Emblem faction={faction} />
    </span>
  );
}
