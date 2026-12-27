import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Inspector.module.css";

interface InspectorProps {
  label: string;
  /** Changes with the thing shown: the panel then starts at its top again. */
  shownKey: string;
  /** Covers the page in a narrow window, and stands beside the table in a wide one. */
  covering: boolean;
  /** Undefined when there is nothing to go back to. */
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** The panel with the details of one row. */
export function Inspector({ label, shownKey, covering, onBack, onClose, children }: InspectorProps) {
  const panel = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
    if (covering) closeButton.current?.focus({ preventScroll: true });
  }, [shownKey, covering]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      {covering && <div className={styles.shade} onClick={onClose} />}
      <aside ref={panel} aria-label={label} className={styles.inspector}>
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
      </aside>
    </>
  );
}

export function InspectorSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h3 className="kicker">{title}</h3>
      {children}
    </section>
  );
}
