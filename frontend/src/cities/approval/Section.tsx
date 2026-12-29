import type { ReactNode } from "react";
import styles from "./Approval.module.css";

interface SectionProps {
  /** Its place in the address, "#lowers". */
  id: string;
  title: string;
  /** How many rows it has. */
  amount?: number;
  /** Between the title and the table. */
  begins?: ReactNode;
  children: ReactNode;
}

/** One question of a player, and the table that answers it. */
export const Section = ({ id, title, amount, begins, children }: SectionProps) => (
  <section aria-labelledby={id} className={styles.section}>
    <div className={styles.heading}>
      <h2 id={id} tabIndex={-1}>
        {title}
      </h2>
      {amount !== undefined && <span className="muted">{amount}</span>}
      {begins}
    </div>
    {children}
  </section>
);
