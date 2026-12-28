import type { ReactNode } from "react";
import styles from "./HowItWorks.module.css";

/** The rules behind a table, folded: they are read once. */
export function HowItWorks({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={styles.how}>
      <summary>{title}</summary>
      <div className={styles.parts}>{children}</div>
    </details>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="kicker">{title}</h2>
      {children}
    </section>
  );
}
