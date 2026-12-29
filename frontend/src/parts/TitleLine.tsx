import type { ReactNode } from "react";
import { keepsFocus } from "./keepsFocus";
import { Tabs, type TabsProps } from "./Tabs";
import { countPlace } from "./thenToCount";
import { useMedia } from "./useMedia";
import styles from "./TitleLine.module.css";

/** Windows without room for a title and tabs in one line. The same width stands in the CSS module. */
const isTooNarrow = "(max-width: 640px)";

interface TitleLineProps {
  /** What the page has, with the number where it is known: "24 units". */
  title: string;
  /** It says how much was found: thenToCount. */
  isCount?: true;
  /** The button of what can stand at the left. Null: it stands over that already, beside this line. */
  side?: ReactNode;
  /** The parts of the page, as small buttons. */
  tabs?: TabsProps;
  /** A box to type into. It stands before the title, whose number changes with every letter. */
  box?: ReactNode;
  /** What is on, and what belongs to everything below. */
  children?: ReactNode;
}

/** The only line between the bar and what a page is about: what opens the left side, the ways to the other parts, and what this one has. */
export function TitleLine({ title, isCount, side, tabs, box, children }: TitleLineProps) {
  const isNarrow = useMedia(isTooNarrow);
  const isUnder = isNarrow && !!tabs?.isUnderOnPhone;
  const buttons = tabs && <Tabs {...tabs} />;
  // Without a button its place stays empty, so that the parts of a page stand still from one to the next.
  const hasPlace = side !== null && (side !== undefined || (tabs !== undefined && !tabs.isAtEdge));
  const classes = [styles.line, isUnder && styles.tabsUnder, side === undefined && !tabs && styles.titleFirst];
  return (
    <div className={classes.filter(Boolean).join(" ")}>
      {hasPlace && <div className={styles.side}>{side}</div>}
      {!isUnder && buttons}
      {box}
      <h1 {...(isCount && { ...countPlace, "aria-live": "polite", ref: keepsFocus(countPlace.id) })}>
        {title}
      </h1>
      {children}
      {isUnder && buttons}
    </div>
  );
}
