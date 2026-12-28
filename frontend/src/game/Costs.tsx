import { listed } from "./listed";
import { CurrencyIcon } from "./CurrencyIcon";
import { amountInWords } from "./price";
import type { Cost } from "./types";
import styles from "./Costs.module.css";

interface CostsProps {
  costs: Cost[];
  purpose?: string;
  /** For a table: the icon stands for the name, which is only heard. A price that is not confirmed is left to the details. */
  isShort?: true;
}

/** Prices: "180 Industry and 15 Titanium". One that is in the game's data but looks like a leftover stands under them, with that doubt. */
export function Costs({ costs, purpose, isShort }: CostsProps) {
  const sure = costs.filter((cost) => !cost.notConfirmed);
  const doubtful = costs.filter((cost) => cost.notConfirmed);
  if (isShort) return sure.map((cost) => <OneCost key={cost.currency.key} cost={cost} isShort />);
  return (
    <>
      {allOf(sure)}
      {purpose && <span className="muted"> {purpose}</span>}
      {doubtful.length > 0 && <small className={styles.doubtful}>also {allOf(doubtful)}, not confirmed</small>}
    </>
  );
}

const allOf = (costs: Cost[]) => listed(costs.map((cost) => <OneCost key={cost.currency.key} cost={cost} />));

function OneCost({ cost, isShort }: { cost: Cost; isShort?: true }) {
  const { currency } = cost;
  return (
    <span className={`${styles.cost} ${isShort ? styles.short : ""}`}>
      {amountInWords(cost)}
      {"\u00a0"}
      <CurrencyIcon of={currency} />
      <span className={isShort && "heard"}>{currency.name}</span>
    </span>
  );
}
