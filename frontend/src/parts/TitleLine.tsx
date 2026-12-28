import type { ReactNode } from "react";
import { Tabs, type Tab } from "./Tabs";
import { countPlace } from "./thenToCount";
import styles from "./TitleLine.module.css";

interface TitleLineProps {
  /** What the page has, with the number where it is known: "24 units". */
  title: string;
  /** The parts of the page, as small buttons beside the title. */
  tabs?: { label: string; tabs: Tab[] };
  /** What is on, and what belongs to everything below. */
  children?: ReactNode;
}

/** The only line between the bar and what a page is about. */
export function TitleLine({ title, tabs, children }: TitleLineProps) {
  return (
    <div className={styles.line}>
      <h1 {...countPlace} aria-live="polite">
        {title}
      </h1>
      {tabs && <Tabs {...tabs} />}
      {children}
    </div>
  );
}
