import styles from "./NoFixedEra.module.css";

/** In a column with the title "Era": it can be had, only not with an Era. "None" read as if nobody could have it. */
export const NoFixedEra = () => <span className={`muted ${styles.words}`}>not fixed</span>;
