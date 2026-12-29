import { listed } from "./listed";
import { CurrencyIcon } from "./CurrencyIcon";
import { amountInWords } from "./price";
import type { Cost } from "./types";
import styles from "./Costs.module.css";

interface CostsProps {
  costs: Cost[];
  purpose?: string;
}

/**
 * Prices in words: "180 Industry and 15 Titanium". A table has ShortPrice. One that is in the game's data but looks like a leftover
 * stands under them, with that doubt.
 */
export function Costs({ costs, purpose }: CostsProps) {
  const sure = costs.filter((cost) => !cost.notConfirmed);
  const doubtful = costs.filter((cost) => cost.notConfirmed);
  return (
    <>
      {allOf(sure)}
      {purpose && <span className="muted"> {purpose}</span>}
      {doubtful.length > 0 && <small className={styles.doubtful}>also {allOf(doubtful)}, not confirmed</small>}
    </>
  );
}

const allOf = (costs: Cost[]) => listed(costs.map((cost) => <OneCost key={cost.currency.key} cost={cost} />));

function OneCost({ cost }: { cost: Cost }) {
  const { currency } = cost;
  return (
    <span className={styles.cost}>
      {amountInWords(cost)}
      {"\u00a0"}
      <CurrencyIcon of={currency} />
      {currency.name}
    </span>
  );
}
