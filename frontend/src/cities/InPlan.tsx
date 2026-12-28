import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import styles from "./InPlan.module.css";

interface InPlanProps {
  technology: Named;
  plan: OpenPlan;
}

/** Where the technology that unlocks a building stands in the plan, or the button that adds it. */
export function InPlan({ technology, plan }: InPlanProps) {
  if (plan.isStarting(technology)) return <span className="muted"> · you start with it</span>;
  const step = plan.stepOf(technology);
  return (
    <div className={styles.inPlan}>
      {step && <p>In your plan, {step.place ? `place ${step.place}` : "but not counted"}</p>}
      {/* It stays when it is pressed, and so does the keyboard. */}
      <button onClick={() => (step ? plan.remove(technology) : plan.put(technology))}>
        {step ? `Remove ${technology.name} from plan` : `+ Add ${technology.name} to plan`}
      </button>
    </div>
  );
}
