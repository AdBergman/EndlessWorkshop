import type { ReactNode } from "react";
import { keepsFocus } from "./keepsFocus";
import { Tabs, type TabsProps } from "./Tabs";
import { countPlace } from "./thenToCount";
import { useMedia } from "./useMedia";
import styles from "./TitleLine.module.css";

/** Windows without room for a title and tabs in one line. The same width stands in the CSS module. */
const isTooNarrow = "(max-width: 640px)";

export interface Whose {
  words: string;
  /** What the button is called: "Remove the filter Kin of Sheredyn". */
  off: string;
  onOff: () => void;
}

interface TitleLineProps {
  /** What the page has, with the number where it is known: "24 units". */
  title: string;
  /** Of whom only: "of the Kin of Sheredyn", under the title and with a button that takes it away. */
  whose?: Whose;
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
export function TitleLine({ title, whose, isCount, widest, tabs, children }: TitleLineProps) {
  const isNarrow = useMedia(isTooNarrow);
  const isUnder = isNarrow && !!tabs?.isUnderOnPhone;
  const buttons = tabs && <Tabs {...tabs} />;
  const classes = [styles.line, tabs && styles.withTabs, tabs?.isMenuOnPhone && styles.withMenu, isUnder && styles.tabsUnder];
  return (
    <div className={classes.filter(Boolean).join(" ")}>
      <div className={styles.title}>
        <h1 data-widest={widest} {...(isCount && { ...countPlace, "aria-live": "polite", ref: keepsFocus(countPlace.id) })}>
          {whose ? `${title} ` : title}
          {whose && <span className={styles.whose}>{whose.words}</span>}
        </h1>
        {whose && (
          <button className={styles.off} aria-label={whose.off} onClick={whose.onOff}>
            ×
          </button>
        )}
      </div>
      {!isUnder && buttons}
      {children}
      {isUnder && buttons}
    </div>
  );
}
