import { science } from "@/game/plan/words";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import styles from "./columns.module.css";

interface ConditionsProps {
  technology: Technology;
  /** What the heading above it says. */
  usualPrice?: number;
  /** It does not stand under the heading of its Era. */
  saysEra?: boolean;
}

/** What stands in the way of a technology, seen without opening it. */
export function Conditions({ technology, usualPrice, saysEra }: ConditionsProps) {
  const { era, requires, excludes, lowestPrice } = technology;
  const names = (some: Ref[]) => some.map((other) => other.name).join(", ");
  return (
    <>
      {requires.length > 0 && <small className={styles.condition}>Prerequisite: {names(requires)}</small>}
      {excludes.length > 0 && <small className={styles.condition}>Exclusive with {names(excludes)}</small>}
      {era && lowestPrice === undefined && <small className={styles.condition}>Price not known</small>}
      {lowestPrice !== undefined && (saysEra || lowestPrice !== usualPrice) && (
        <small className={styles.condition}>
          {saysEra ? `Era ${era}, from` : "From"} {science(lowestPrice)}
        </small>
      )}
    </>
  );
}
