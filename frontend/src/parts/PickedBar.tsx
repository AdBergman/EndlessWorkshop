import type { ReactNode } from "react";
import styles from "./PickedBar.module.css";

interface PickedBarProps {
  label: string;
  /** What has been ticked so far. A screen reader says each change. */
  words: string;
  /** Buttons. */
  children: ReactNode;
}

/** On a phone: stays at the lower edge while something is ticked. */
export function PickedBar({ label, words, children }: PickedBarProps) {
  return (
    <section className={styles.bar} aria-label={label}>
      <span aria-live="polite">{words}</span>
      {children}
    </section>
  );
}
