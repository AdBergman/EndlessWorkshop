import { science } from "@/game/plan/words";
import type { Technology } from "@/game/technologyTypes";
import type { Ref } from "@/game/types";
import styles from "./columns.module.css";

/** What stands in the way of a technology, seen without opening it. */
export function Conditions({ technology, usualPrice }: { technology: Technology; usualPrice: number | undefined }) {
  const { era, requires, excludes, lowestPrice } = technology;
  const names = (some: Ref[]) => some.map((other) => other.name).join(", ");
  return (
    <>
      {requires.length > 0 && <small className={styles.condition}>Prerequisite: {names(requires)}</small>}
      {excludes.length > 0 && <small className={styles.condition}>Exclusive with {names(excludes)}</small>}
      {era && lowestPrice === undefined && <small className={styles.condition}>Price not known</small>}
      {lowestPrice !== undefined && lowestPrice !== usualPrice && (
        <small className={styles.condition}>From {science(lowestPrice)}</small>
      )}
    </>
  );
}
