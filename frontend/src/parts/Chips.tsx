import type { ReactNode } from "react";
import styles from "./Chips.module.css";
import { focusSearch } from "./focusSearch";

export interface Chip {
  key: string;
  name: string;
  /** What a press does, for a reader who hears the page. */
  label: string;
  onRemove: () => void;
}

/** What is chosen. A press on one takes it away. */
export function Chips({ chips, children }: { chips: Chip[]; children?: ReactNode }) {
  return (
    <div className={styles.chips}>
      {chips.map(({ key, name, label, onRemove }) => (
        <button
          key={key}
          aria-label={label}
          onClick={() => {
            onRemove();
            focusSearch();
          }}
        >
          {name} ×
        </button>
      ))}
      {children}
    </div>
  );
}
