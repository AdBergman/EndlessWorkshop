import type { ReactNode } from "react";
import styles from "./PickedBar.module.css";

interface PickedBarProps {
  label: string;
  /** What has been ticked so far. A screen reader says each change. */
  words: string;
  /** Buttons. */
  children: ReactNode;
  /** What one of the buttons has done, in a line below them. */
  news?: ReactNode;
}

/** Stays at the lower edge while something is ticked. */
export function PickedBar({ label, words, children, news }: PickedBarProps) {
  return (
    <section className={news ? `${styles.bar} ${styles.withNews}` : styles.bar} aria-label={label}>
      <span aria-live="polite">{words}</span>
      {children}
      {news}
    </section>
  );
}
