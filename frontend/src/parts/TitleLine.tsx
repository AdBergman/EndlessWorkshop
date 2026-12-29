import type { ReactNode } from "react";
import { keepsFocus } from "./keepsFocus";
import { Tabs, type Tab } from "./Tabs";
import { countPlace } from "./thenToCount";
import { useMedia } from "./useMedia";
import styles from "./TitleLine.module.css";

export interface PageTabs {
  label: string;
  tabs: Tab[];
  /** On a phone they have a line of their own under the title, and what belongs to the page stands beside it. */
  isUnderOnPhone?: true;
}

/** Windows without room for a title and tabs in one line. The same width stands in the CSS module. */
const isTooNarrow = "(max-width: 640px)";

interface TitleLineProps {
  /** What the page has, with the number where it is known: "24 units". */
  title: string;
  /** It says how much was found: thenToCount. */
  isCount?: true;
  /** The longest it gets while somebody types into a box beside it. That box stays where it is then. */
  widest?: string;
  /** The parts of the page, as small buttons beside the title. */
  tabs?: PageTabs;
  /** What is on, and what belongs to everything below. */
  children?: ReactNode;
}

/** The only line between the bar and what a page is about. */
export function TitleLine({ title, isCount, widest, tabs, children }: TitleLineProps) {
  const isNarrow = useMedia(isTooNarrow);
  const isUnder = isNarrow && !!tabs?.isUnderOnPhone;
  const buttons = tabs && <Tabs label={tabs.label} tabs={tabs.tabs} />;
  return (
    <div className={[styles.line, tabs && styles.withTabs, isUnder && styles.tabsUnder].filter(Boolean).join(" ")}>
      <h1 data-widest={widest} {...(isCount && { ...countPlace, "aria-live": "polite", ref: keepsFocus(countPlace.id) })}>
        {title}
      </h1>
      {!isUnder && buttons}
      {children}
      {isUnder && buttons}
    </div>
  );
}
