import { useState, type ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Chips } from "./Chips";
import { countPlace } from "./thenToCount";
import { Toolbar } from "./Toolbar";
import { phone, useMedia } from "./useMedia";
import styles from "./FilterLine.module.css";

export interface FilterInWords {
  name: string;
  /** Nothing while the filter is off. */
  words?: string;
  /** No control says it, so its chip stands there on every screen. */
  chipOnly?: true;
}

interface FilterLineProps {
  search: ReactNode;
  /** The filters that are needed every time. */
  choices: ReactNode;
  /** One that is in view on a phone too, in a line of its own. */
  always?: ReactNode;
  /** The others, folded behind one button. */
  more?: ReactNode;
  /** How many of the others are on. */
  moreOn?: number;
  onClearMore?: () => void;
  /** Every filter of the page. */
  filters: FilterInWords[];
  onRemove: (name: string) => void;
  onReset: () => void;
  /** What was found, in words. Undefined while it is on the way. */
  count?: string;
  /** Another button, before the count. */
  children?: ReactNode;
}

/** The filters above a table: in one line, or on a phone folded behind one button, with a chip for each that is on. */
export function FilterLine(props: FilterLineProps) {
  const { search, choices, always, more, moreOn = 0, onClearMore, filters, onRemove, onReset, count, children } = props;
  const onPhone = useMedia(phone);
  const { params } = useAddress();
  // A phone starts with all of them folded: its chips say what is on.
  const [isOpen, setOpen] = useState(moreOn > 0 && !onPhone);

  const chips = filters.flatMap(({ name, words, chipOnly }) =>
    words && (onPhone || chipOnly)
      ? { key: name, name: words, label: `Remove the filter ${words}`, onRemove: () => onRemove(name) }
      : [],
  );
  const reset = (
    <button className="quiet" onClick={onReset}>
      Reset
    </button>
  );
  // The answer has the names for the chips, so they come late.
  const isChipComing = count === undefined && filters.some(({ name, chipOnly }) => (onPhone || chipOnly) && params.get(name));
  const comingChip = isChipComing && <i className={styles.coming} />;
  const found = (
    <small {...countPlace} className={styles.count} aria-live="polite">
      {count}
    </small>
  );

  if (onPhone) {
    return (
      <>
        <Toolbar>
          {search}
          <button aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
            Filters{chips.length > 0 && ` (${chips.length})`}
          </button>
        </Toolbar>
        {isOpen && (
          <div className={styles.more}>
            {choices}
            {more}
            {reset}
          </div>
        )}
        {always}
        <Chips chips={chips}>
          {comingChip}
          {children}
          {found}
        </Chips>
      </>
    );
  }
  return (
    <>
      <Toolbar>
        {search}
        {choices}
        {always && <div className={styles.always}>{always}</div>}
        {more && (
          <button aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
            More {moreOn > 0 ? `(${moreOn})` : isOpen ? "−" : "+"}
          </button>
        )}
        {reset}
        {children}
        {found}
      </Toolbar>
      {more && isOpen && (
        <div className={styles.more}>
          {more}
          <button onClick={onClearMore}>Clear these</button>
        </div>
      )}
      {(chips.length > 0 || isChipComing) && <Chips chips={chips}>{comingChip}</Chips>}
    </>
  );
}
