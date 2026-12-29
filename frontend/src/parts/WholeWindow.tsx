import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { thenToCount } from "./thenToCount";
import styles from "./WholeWindow.module.css";

interface WholeWindowProps {
  /** For a screen reader: "Compare units". */
  label: string;
  title: string;
  /** Beside the title. It stays in view, like the way out. A phone has it on the next line. */
  head?: ReactNode;
  /** What a phone has beside the title as well. */
  beside?: ReactNode;
  /** Of the button and of Escape. */
  onClose: () => void;
  /** Of what stands under the head. */
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** A page of its own over the list, not a box. It hangs in the page, like everything that has its look from there. */
export function WholeWindow({ label, title, head, beside, onClose, className = "", style, children }: WholeWindowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    // The browser would mark the way out.
    top.current?.focus();
  }, []);
  function leave() {
    // Opened by its address, it has no button to go back to.
    if (document.activeElement === document.body) thenToCount(onClose);
    else onClose();
  }
  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={label} onClose={leave}>
      <div className={styles.head}>
        <h2 ref={top} tabIndex={-1}>
          {title}
        </h2>
        {beside}
        <button className={styles.close} aria-label="Close" onClick={() => dialog.current?.close()}>
          ✕
        </button>
        {head}
      </div>
      <div className={`${styles.content} ${className}`} style={style}>
        {children}
      </div>
    </dialog>
  );
}
