import type { Named } from "@/game/named";
import { whereInPlan } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import { capitalized } from "@/parts/capitalized";
import styles from "./InPlan.module.css";

interface InPlanProps {
  technology: Named;
  plan: OpenPlan;
  /** The row says where it stands. */
  isPlaceInRow?: boolean;
}

/** Where the technology that unlocks a building stands in the plan, or the button that adds it. */
export function InPlan({ technology, plan, isPlaceInRow }: InPlanProps) {
  const place = capitalized(whereInPlan(plan, technology));
  if (plan.isStarting(technology)) return !isPlaceInRow && <div className="muted">{place}</div>;
  const step = plan.stepOf(technology);
  return (
    <div className={styles.inPlan}>
      {step && !isPlaceInRow && <p>{place}</p>}
      {/* It stays when it is pressed, and so does the keyboard. */}
      <button onClick={() => (step ? plan.remove(technology) : plan.put(technology))}>
        {step ? `Remove ${technology.name} from plan` : `+ Add ${technology.name} to plan`}
      </button>
    </div>
  );
}
