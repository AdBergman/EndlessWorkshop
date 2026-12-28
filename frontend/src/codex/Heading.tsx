import type { ReactNode } from "react";
import styles from "./WinningPage.module.css";

interface HeadingProps {
  /** Its place in an address. */
  id: string;
  children: ReactNode;
}

/** The heading of a part. An address can lead to it, and the keyboard goes on from there. */
export const Heading = ({ id, children }: HeadingProps) => (
  <h2 id={id} tabIndex={-1} className={styles.heading}>
    {children}
  </h2>
);
