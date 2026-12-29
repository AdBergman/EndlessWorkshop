import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import styles from "./WholeWindow.module.css";

interface WholeWindowProps {
  /** For a screen reader: "Compare units". */
  label: string;
  title: string;
  /** Beside the title. It stays in view, like the way out. */
  head?: ReactNode;
  /** Of the button and of Escape. */
  onClose: () => void;
  /** Of what stands under the head. */
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** A page of its own over the list, not a box. */
export function WholeWindow({ label, title, head, onClose, className = "", style, children }: WholeWindowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={label} onClose={onClose}>
      <div className={styles.head}>
        <h2>{title}</h2>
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
