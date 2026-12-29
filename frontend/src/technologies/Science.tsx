import { CurrencyIcon } from "@/game/CurrencyIcon";
import styles from "@/game/technologies/Facts.module.css";
import type { Ref } from "@/game/types";

const science: Ref = { kind: "term", key: "GameScience", name: "Science" };

/** An amount of it, for a place without room for the word, which is only heard. */
export const Science = ({ amount }: { amount: number }) => (
  <span className={styles.science}>
    {amount.toLocaleString("en")} <CurrencyIcon of={science} />
    <span className="heard">Science</span>
  </span>
);
