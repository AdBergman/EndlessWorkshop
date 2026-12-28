import type { OpenPlan } from "@/game/plan/usePlans";
import type { Technology } from "@/game/technologyTypes";
import styles from "./PlanButton.module.css";

/** Puts a technology into the plan and takes it out again. In the plan it shows the place. */
export function PlanButton({ technology: { ref }, plan }: { technology: Technology; plan: OpenPlan }) {
  if (plan.isStarting(ref)) {
    return (
      <span className={styles.start} role="img" aria-label="You start with it" title="You start with it">
        ✓
      </span>
    );
  }
  const step = plan.stepOf(ref);
  if (!step) {
    return (
      <button className={styles.button} aria-pressed="false" aria-label={`Add ${ref.name} to the plan`} onClick={() => plan.put(ref)}>
        +
      </button>
    );
  }
  const where = step.place ? `place ${step.place} in the plan` : "in the plan but not counted";
  return (
    <button className={styles.button} aria-pressed="true" aria-label={`${ref.name}, ${where}, remove`} onClick={() => plan.remove(ref)}>
      {step.place ?? "–"}
    </button>
  );
}
