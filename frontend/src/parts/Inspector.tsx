import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import styles from "./Inspector.module.css";

interface InspectorProps {
  label: string;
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
  const { label, shownKey, covering, openButton, onBack, onClose, children } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement>(null);
  const lastKey = useRef("");

  useLayoutEffect(() => {
    const focused = focusedElement();
    if (panel.current) panel.current.scrollTop = 0;
    if (focused && !panel.current?.contains(focused)) opener.current = focused;
    // The button that led from one thing to the next is gone, and the focus with it.
    if (!focused && lastKey.current && lastKey.current !== shownKey) closeButton.current?.focus({ preventScroll: true });
    lastKey.current = shownKey;
  }, [shownKey]);

  useLayoutEffect(() => {
    const [thisDialog, thisPanel] = [dialog.current, panel.current];
    const fallback = openButton.current ?? document.querySelector<HTMLElement>("tr[aria-current] [data-opens]");
    if (thisDialog) {
      thisDialog.showModal();
      closeButton.current?.focus({ preventScroll: true });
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
      const isTyping = (event.target as Element).closest?.("input:not([type=checkbox]), select, textarea");
      if (event.key === "Escape" && !isTyping && !document.querySelector("dialog[open]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [covering, onClose]);

  const content = (
    <>
      <div className={styles.top}>
        <button className="quiet" disabled={!onBack} onClick={onBack}>
          ← Back
        </button>
        <span className="kicker">Inspector</span>
        <button ref={closeButton} className="quiet" aria-label="Close inspector" onClick={onClose}>
          ✕
        </button>
      </div>
      {children}
    </>
  );
  if (!covering) {
    return (
      <aside ref={panel} aria-label={label} className={styles.inspector}>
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
      <div ref={panel} className={styles.inspector}>
        {content}
      </div>
    </dialog>
  );
}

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
