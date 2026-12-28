import styles from "./GrowingPrice.module.css";
import { firstPriceInWords } from "./price";
import type { Cost } from "./types";
import { allOf } from "./words";

interface GrowingPriceProps {
  costs: Cost[];
  /** "30 Corpses, +30 per Feedhole" in one line, where there is no room for two. */
  inOneLine?: true;
}

/** What the first one costs, and under it what makes the next ones dearer. The details on Cities have the whole rule. */
export function GrowingPrice({ costs, inOneLine }: GrowingPriceProps) {
  if (costs.length === 0) return <span className="muted">No price</span>;
  const growing = costs.filter((cost) => cost.grows && cost.grows.by.length > 0);
  const parts = growing.flatMap(({ grows, currency }) =>
    // With two prices each part says which of them it raises.
    grows!.by.map(({ amount, per }) => `+${amount}${growing.length > 1 ? ` ${currency.name}` : ""} per ${per}`),
  );
  return (
    <>
      {inOneLine ? allOf(costs.map(firstPriceInWords)) : costs.map((cost) => <div key={cost.currency.key}>{firstPriceInWords(cost)}</div>)}
      {parts.length > 0 && (inOneLine ? `, ${parts.join(", ")}` : <small className={styles.parts}>{parts.join(", ")}</small>)}
    </>
  );
}
