import { priceInWords } from "./price";
import type { Cost } from "./types";
import styles from "./Costs.module.css";

/** Prices in words. One that is in the game's data but looks like a leftover stands under them, with that doubt. */
export function Costs({ costs, purpose }: { costs: Cost[]; purpose?: string }) {
  const doubtful = costs.filter((cost) => cost.notConfirmed);
  return (
    <>
      {priceInWords(costs.filter((cost) => !cost.notConfirmed))}
      {purpose && <span className="muted"> {purpose}</span>}
      {doubtful.length > 0 && <small className={styles.doubtful}>also {priceInWords(doubtful)}, not confirmed</small>}
    </>
  );
}
