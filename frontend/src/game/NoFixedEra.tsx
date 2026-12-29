import styles from "./NoFixedEra.module.css";

/** In the column of the Eras: it can be had, only not with an Era. "None" read as if nobody could have it. */
export const NoFixedEra = () => <span className={`muted ${styles.words}`}>No&nbsp;fixed Era</span>;
