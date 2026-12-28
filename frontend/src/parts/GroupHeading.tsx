import type { ReactNode } from "react";
import styles from "./GroupHeading.module.css";

interface GroupHeadingProps {
  title: ReactNode;
  /** How many rows stand under it. */
  amount?: number;
  note?: ReactNode;
  /** What can be opened or pressed there. */
  children?: ReactNode;
}

/** Over the rows of an Era, or of another kind of things. */
export function GroupHeading({ title, amount, note, children }: GroupHeadingProps) {
  return (
    <div className={styles.heading}>
      <strong className={styles.title}>{title}</strong>
      {amount !== undefined && <span> {amount}</span>}
      {note && <span className={styles.note}> {note}</span>}
      {children}
    </div>
  );
}
