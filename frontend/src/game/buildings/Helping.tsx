import type { ReactNode } from "react";
import styles from "./lines.module.css";

/** The words that answer "Helps with". */
export const Helping = ({ children }: { children: ReactNode }) => <strong className={styles.helps}>{children}</strong>;
