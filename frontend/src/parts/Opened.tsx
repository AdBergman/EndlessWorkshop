import type { ReactNode } from "react";
import { PlaceName } from "@/app/whereFrom";
import { TabTitle } from "@/components/Seo/TabTitle";
import type { Opened as OpenedThing } from "./useOpened";
import styles from "./Opened.module.css";

interface OpenedProps {
  /** What it shows: "Unit". */
  kind: string;
  opened: OpenedThing<{ ref: { key: string; name: string } }>;
  children: ReactNode;
}

/** The details of the open row. A DataTable puts them under it. */
export function Opened({ kind, opened, children }: OpenedProps) {
  const { shown, gone, title, close } = opened;
  if (!shown && !gone) return null;
  return (
    <section aria-label={`${kind} details`} data-details className={styles.opened}>
      {title && <TabTitle title={title} />}
      <button className={`quiet ${styles.close}`} aria-label="Close details" onClick={close}>
        ✕
      </button>
      <PlaceName value={shown?.ref.name}>{children}</PlaceName>
    </section>
  );
}

/** The lines of a section. */
export function OpenedList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

interface OpenedSectionProps {
  title: string;
  /** Stands across from the title: what everything in the section holds for. */
  note?: string;
  children: ReactNode;
}

export function OpenedSection({ title, note, children }: OpenedSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.title}>
        <h3>{title}</h3>
        {note && <small>{note}</small>}
      </div>
      {children}
    </section>
  );
}
