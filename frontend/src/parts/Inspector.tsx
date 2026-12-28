import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { enterInspector } from "./enterInspector";
import styles from "./Inspector.module.css";
import { isTyping } from "./isTyping";

interface InspectorProps {
  /** What it shows: "Unit". */
  kind: string;
  /** Changes with the thing shown: the panel then starts at its top again. Empty while nothing is loaded. */
  shownKey: string;
  /** Covers the page in a narrow window, and stands beside the table in a wide one. */
  covering: boolean;
  /**
   * The button that opens the panel. It gets the focus after closing when nothing else opened the panel. Without the
   * button, after following a link in a narrow window, the name in the table, marked with data-opens, gets it.
   */
  openButton: RefObject<HTMLButtonElement | null>;
  /** Undefined when there is nothing to go back to. */
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** The panel with the details of one row. */
export function Inspector(props: InspectorProps) {
  const { kind, shownKey, covering, openButton, onBack, onClose, children } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement>(null);
  const lastKey = useRef("");
  /** Whether the keyboard is in the panel. It stays true when what had the focus is taken away. */
  const isInside = useRef(false);

  useLayoutEffect(() => {
    const focused = focusedElement();
    const isNew = lastKey.current !== shownKey;
    lastKey.current = shownKey;
    if (isNew && panel.current) panel.current.scrollTop = 0;
    if (focused && !panel.current?.contains(focused)) {
      isInside.current = false;
      if (isNew) opener.current = focused;
    } else if (isInside.current && (isNew || !focused)) {
      // Whoever follows a link or Back in here goes on at the new name, and so does whoever pressed a button that is gone.
      enterInspector();
    }
  });

  useLayoutEffect(() => {
    const [thisDialog, thisPanel] = [dialog.current, panel.current];
    const fallback = openButton.current ?? openName();
    if (thisDialog) {
      thisDialog.showModal();
      enterInspector();
    }
    // Whoever closes the panel goes on where they opened it.
    return () => {
      const focused = focusedElement();
      thisDialog?.close();
      if (focused && !thisPanel?.contains(focused)) return;
      const target = opener.current?.isConnected ? opener.current : fallback;
      target?.focus({ preventScroll: true });
    };
  }, [covering, openButton]);

  useEffect(() => {
    // A dialog knows this key itself.
    if (covering) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || isTyping(event) || document.querySelector("dialog[open]")) return;
      // From the panel it leads back to the table first.
      const isIn = panel.current?.contains(event.target as Node);
      const name = isIn ? (openName() ?? opener.current) : null;
      if (name?.isConnected) name.focus();
      else onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [covering, onClose]);

  const content = (
    <>
      <div className={styles.top}>
        {onBack && (
          <button className={`quiet ${styles.back}`} onClick={onBack}>
            ← Back
          </button>
        )}
        <span className={`kicker ${styles.kind}`}>{kind}</span>
        <small className={styles.enter}>Enter again: go in</small>
        <small className={styles.escape}>Esc: back to the table</small>
        <button className={`quiet ${styles.close}`} aria-label="Close inspector" onClick={onClose}>
          ✕
        </button>
      </div>
      {children}
    </>
  );
  const label = `${kind} inspector`;
  const panelProps = {
    ref: panel,
    "data-inspector": true,
    onFocus: () => {
      isInside.current = true;
    },
    onBlur: () => {
      isInside.current = false;
    },
  };
  if (!covering) {
    return (
      <aside {...panelProps} aria-label={label} className={`${styles.inspector} ${styles.beside}`}>
        {content}
      </aside>
    );
  }
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className={styles.cover}
      // Not when the panel itself is taken away or put back: only when the reader closed it.
      onClose={() => dialog.current?.open === false && onClose()}
      // The panel fills the dialog, so a click on the dialog itself is a click beside it.
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div {...panelProps} className={styles.inspector}>
        {content}
      </div>
    </dialog>
  );
}

/** The name of what is open, in the table or the tree. */
const openName = () => document.querySelector<HTMLElement>("[aria-current] [data-opens]");

function focusedElement(): HTMLElement | undefined {
  const focused = document.activeElement;
  return focused instanceof HTMLElement && focused !== document.body ? focused : undefined;
}

/** The lines of a section. */
export function InspectorList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

interface InspectorSectionProps {
  title: string;
  /** Stands across from the title: what everything in the section holds for. */
  note?: string;
  children: ReactNode;
}

export function InspectorSection({ title, note, children }: InspectorSectionProps) {
  return (
    <section className={styles.section}>
      <div className={styles.title}>
        <h3 className="kicker">{title}</h3>
        {note && <small>{note}</small>}
      </div>
      {children}
    </section>
  );
}
