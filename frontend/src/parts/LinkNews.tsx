import type { ReactNode } from "react";
import styles from "./LinkNews.module.css";

interface LinkNewsProps {
  /** For the reader to copy, when the browser did not. */
  link?: string;
  /** Of the field with it. */
  label: string;
  /** In words. Nothing until something has happened. */
  children: ReactNode;
}

/** What came of copying a link. It stands behind the button, in the line below. */
export function LinkNews({ link, label, children }: LinkNewsProps) {
  return (
    <div role="status" className={styles.news}>
      {children}
      {link && <input readOnly aria-label={label} value={link} autoFocus onFocus={(event) => event.target.select()} />}
    </div>
  );
}
