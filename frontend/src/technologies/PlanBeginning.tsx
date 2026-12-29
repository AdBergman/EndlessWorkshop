import { isFor } from "@/game/isFor";
import { beginsLater, type WorkedOut } from "@/game/plan/plan";
import { technologies } from "@/game/plan/planWords";
import { allOf } from "@/game/words";
import { NumberField } from "./NumberField";
import styles from "./PlanBeginning.module.css";

interface PlanBeginningProps {
  plan: WorkedOut;
  /** Undefined for a plan that is only to be read. */
  onChange?: (known: number) => void;
}

/** "With 8 technologies known": where a plan begins, because its first price and its next Era follow from that. */
export function PlanBeginning({ plan, onChange }: PlanBeginningProps) {
  const { known, starting, faction } = plan;
  if (!onChange) return beginsLater(plan) && <span>With {technologies(known)} known</span>;
  const all = [...plan.technologies.values()].filter((technology) => technology.era && isFor(technology, faction));
  return (
    <span className={styles.beginning} title={starting.length > 0 ? `${allOf(starting.map(({ ref }) => ref.name))} count too` : undefined}>
      With
      <NumberField
        label="Technologies known when the plan begins"
        value={known}
        lowest={starting.length}
        highest={all.length}
        takesOnLeave
        onChange={onChange}
      />
      <span>
        <span className={styles.what}>technologies </span>known
      </span>
    </span>
  );
}
