import { firstPriceInWords } from "@/game/price";
import type { Cost } from "@/game/types";
import styles from "./GrowingPrice.module.css";

/** In a row: what the first one costs, and under it what makes the next ones dearer. The inspector has the whole rule. */
export function GrowingPrice({ costs }: { costs: Cost[] }) {
  if (costs.length === 0) return <span className="muted">No price</span>;
  const growing = costs.filter((cost) => cost.grows && cost.grows.by.length > 0);
  const parts = growing.flatMap(({ grows, currency }) =>
    // With two prices each part says which of them it raises.
    grows!.by.map(({ amount, per }) => `+${amount}${growing.length > 1 ? ` ${currency.name}` : ""} per ${per}`),
  );
  return (
    <>
      {costs.map(firstPriceInWords).join("\u00a0· ")}
      {parts.length > 0 && <small className={styles.parts}>{parts.join(", ")}</small>}
    </>
  );
}
