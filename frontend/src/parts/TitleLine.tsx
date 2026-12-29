import type { ReactNode } from "react";
import { keepsFocus } from "./keepsFocus";
import { Tabs, type TabsProps } from "./Tabs";
import { countPlace } from "./thenToCount";
import styles from "./TitleLine.module.css";

interface TitleLineProps {
  /** What the page has, with the number where it is known: "24 units". */
  title: string;
  /** It says how much was found: thenToCount. */
  isCount?: true;
  /** The longest it gets while somebody types into a box beside it. That box stays where it is then. */
  widest?: string;
  /** The parts of the page, as small buttons beside the title. */
  tabs?: TabsProps;
  /** What is on, and what belongs to everything below. */
  children?: ReactNode;
}

/** The only line between the bar and what a page is about. */
export function TitleLine({ title, isCount, widest, tabs, children }: TitleLineProps) {
  return (
    <div className={[styles.line, tabs && styles.withTabs, tabs?.isMenuOnPhone && styles.withMenu].filter(Boolean).join(" ")}>
      <h1 data-widest={widest} {...(isCount && { ...countPlace, "aria-live": "polite", ref: keepsFocus(countPlace.id) })}>
        {title}
      </h1>
      {tabs && <Tabs {...tabs} />}
      {children}
    </div>
  );
}
