import type { ReactNode } from "react";
import styles from "./Part.module.css";

interface PartProps {
  title: string;
  /** How many there are. */
  count?: number;
  /** What the title alone does not say. */
  note?: string;
  children: ReactNode;
}

/** A part of an entry, under its heading. */
export const Part = ({ title, count = 0, note, children }: PartProps) => (
  <section className={styles.part}>
    <h2>
      {title} {count > 1 && <small>{count}</small>}
    </h2>
    {note && <p className={styles.note}>{note}</p>}
    {children}
  </section>
);
