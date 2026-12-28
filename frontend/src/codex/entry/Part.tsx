import { use, type ReactNode } from "react";
import { OpenedSection } from "@/parts/Opened";
import { RowAbove } from "./rowAbove";
import styles from "./Part.module.css";

interface PartProps {
  title: string;
  /** How many there are. */
  count?: number;
  /** What the title alone does not say. */
  note?: string;
  children: ReactNode;
}

/** A part of an entry, under its heading. In an opened row it looks as the parts of every other row do. */
export function Part({ title, count = 0, note, children }: PartProps) {
  const amount = count > 1 && <small>{count}</small>;
  if (use(RowAbove)) {
    return (
      <OpenedSection title={title} note={count > 1 ? `${count}` : undefined}>
        {note && <p className={styles.note}>{note}</p>}
        {children}
      </OpenedSection>
    );
  }
  return (
    <section className={styles.part}>
      <h2>
        {title} {amount}
      </h2>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </section>
  );
}
