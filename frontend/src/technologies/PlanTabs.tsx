import { useAddress } from "@/app/useAddress";
import type { WorkedOut } from "@/game/plan/plan";
import { Tabs } from "@/parts/Tabs";
import { openedBy, planLists, toList, type PlanList } from "./planLists";
import styles from "./PlanTabs.module.css";

const names: Record<PlanList, string> = { order: "Order", improvements: "Improvements", districts: "Districts", units: "Units" };

/** The order of a plan, and the lists of what it opens. */
export function PlanTabs({ plan, list }: { plan: WorkedOut; list: PlanList }) {
  const { addressWith } = useAddress();
  return (
    <div className={styles.tabs}>
      <Tabs
        label="Lists of the plan"
        tabs={planLists.map((one) => ({
          name: names[one],
          address: addressWith(toList(one)),
          current: one === list,
          found: one === "order" ? undefined : openedBy(plan, one).length,
        }))}
      />
    </div>
  );
}
