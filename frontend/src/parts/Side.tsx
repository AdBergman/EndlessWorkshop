import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { keepsFocus } from "./keepsFocus";
import styles from "./Side.module.css";

interface SideButtonProps {
  name: "Filters" | "Contents";
  /** The id of what it opens. */
  opens: string;
  isOpen: boolean;
  onPress: () => void;
  /** How many of the filters take rows away. */
  amount?: number;
}

/**
 * Opens and closes what stands at the left of a page. It is the first thing on every page that has one, and does not look like the way to
 * another page. Beside the page it is also the head of what it has opened, and is drawn anew there.
 */
export const SideButton = ({ name, opens, isOpen, onPress, amount = 0 }: SideButtonProps) => (
  <button ref={keepsFocus(opens)} className={styles.button} aria-expanded={isOpen} aria-controls={opens} onClick={onPress}>
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      {signs[name]}
    </svg>
    {name} {amount > 0 && <b>{amount}</b>} {isOpen && <span aria-hidden="true">×</span>}
  </button>
);

const signs = {
  /** Three lines with a knob on each. */
  Filters: (
    <>
      <path d="M1 3h7.5M12.5 3H15M1 8h2.5M7.5 8H15M1 13h5.5M10.5 13H15" />
      <circle cx="10.5" cy="3" r="2" />
      <circle cx="5.5" cy="8" r="2" />
      <circle cx="8.5" cy="13" r="2" />
    </>
  ),
  /** The lines of a list. */
  Contents: <path d="M1.5 3h.01M5 3h10M1.5 8h.01M5 8h10M1.5 13h.01M5 13h10" />,
};

interface SideProps {
  id?: string;
  label?: string;
  /** Its button. It stays in view while the rest scrolls. */
  head: ReactNode;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}

/** What stands beside a page. It stays in view, and scrolls by itself. */
export function Side({ id, label, head, onClose, className = "", children }: SideProps) {
  const place = useRef<HTMLElement>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    // The browser empties a search first.
    if (event.target instanceof HTMLInputElement && event.target.type === "search" && event.target.value) return;
    // One press closes one thing: the opened row listens too.
    event.stopPropagation();
    place.current?.querySelector("button")?.focus();
    onClose();
  };
  return (
    <aside ref={place} id={id} aria-label={label} className={`${styles.side} ${className}`} onKeyDown={onKeyDown}>
      <div className={styles.head}>{head}</div>
      {children}
    </aside>
  );
}
