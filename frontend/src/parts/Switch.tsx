import type { ReactNode } from "react";
import styles from "./Switch.module.css";

interface SwitchProps {
  isOn: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Something that is on or off for a whole table. */
export const Switch = ({ isOn, onToggle, children }: SwitchProps) => (
  <button role="switch" aria-checked={isOn} className={styles.switch} onClick={onToggle}>
    {children}
  </button>
);
