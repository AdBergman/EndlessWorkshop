import { isFor } from "@/game/isFor";
import { beginsLater, type WorkedOut } from "@/game/plan/plan";
import { allOf } from "@/game/words";
import { NumberField } from "./NumberField";
import styles from "./PlanBeginning.module.css";

interface PlanBeginningProps {
  plan: WorkedOut;
  /** Undefined for a plan that is only to be read. */
  onChange?: (known: number) => void;
}

/** "Already researched: 8": where a plan begins, because its first price and its next Era follow from that. */
export function PlanBeginning({ plan, onChange }: PlanBeginningProps) {
  const { known, starting, faction } = plan;
  if (!onChange) return beginsLater(plan) && <span>Already researched: {known}</span>;
  const all = [...plan.technologies.values()].filter((technology) => technology.era && isFor(technology, faction));
  return (
    <span className={styles.beginning} title={starting.length > 0 ? `${allOf(starting.map(({ ref }) => ref.name))} count too` : undefined}>
      Already researched:
      <NumberField
        id="already-researched"
        label="Already researched"
        value={known}
        lowest={starting.length}
        highest={all.length}
        takesOnLeave
        onChange={onChange}
      />
    </span>
  );
}
