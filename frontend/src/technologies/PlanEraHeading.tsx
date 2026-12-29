import type { ReactNode } from "react";
import type { Step } from "@/game/plan/plan";
import { technologies } from "@/game/plan/planWords";
import { science } from "@/game/plan/words";
import { GroupHeading } from "@/parts/GroupHeading";
import styles from "./PlanEraHeading.module.css";

interface PlanEraHeadingProps {
  era: number;
  /** The Science for everything before it. Undefined for the Era that is open when the plan begins. */
  after?: number;
  /** What is researched while it is the last open one. */
  steps: Step[];
  /** It is the only one, so the line over the table says it. */
  isWhole: boolean;
  children?: ReactNode;
}

/** Where an Era begins in a plan, and what its part of the plan costs. */
export const PlanEraHeading = ({ era, after, steps, isWhole, children }: PlanEraHeadingProps) => (
  <GroupHeading
    title={after === undefined ? `Era ${era}` : `Era ${era} begins`}
    note={
      <span className={styles.facts}>
        {after !== undefined && <span className={styles.after}>after {science(after)} </span>}
        {!isWhole && steps.some(({ place }) => place) && <span className={styles.cost}>{costOf(steps)} </span>}
      </span>
    }
  >
    {children}
  </GroupHeading>
);

/** "8 technologies for 3,114 Science". A sum without all of its prices would be wrong, so then only how many they are. */
function costOf(steps: Step[]): string {
  const counted = steps.filter(({ place }) => place);
  const prices = counted.flatMap(({ price }) => price ?? []);
  const isWhole = prices.length === counted.length;
  const amount = technologies(counted.length);
  return isWhole ? `${amount} for ${science(prices.reduce((sum, price) => sum + price, 0))}` : amount;
}
