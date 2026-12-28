import type { ReactNode } from "react";
import { usePopup } from "@/app/usePopup";
import { useMedia } from "./useMedia";
import styles from "./SideNav.module.css";

/** Windows in which nothing stands beside the page. The same width stands in the CSS modules. */
export const small = "(max-width: 1100px)";

interface SideList {
  id: string;
  /** On its button in a small window. */
  label: ReactNode;
  content: ReactNode;
}

interface SideNavProps {
  lists: SideList[];
  /** What stands first in the line of a small window, such as the way back. */
  before?: ReactNode;
  /** What else stands in the line of a small window, at its end. */
  children?: ReactNode;
}

/** Where else a reader can go: beside the page, and in a small window as a line of buttons above it. */
export function SideNav({ lists, before, children }: SideNavProps) {
  const isSmall = useMedia(small);
  if (!isSmall) return <aside className={styles.side}>{lists.map(({ id, content }) => <div key={id}>{content}</div>)}</aside>;
  return (
    <div className={styles.line}>
      {before}
      {lists.map((list) => (
        <Popup key={list.id} {...list} />
      ))}
      {children}
    </div>
  );
}

function Popup({ id, label, content }: SideList) {
  const { button, popup, isOpen, close, toggle } = usePopup();
  return (
    <div className={styles.popup}>
      <button ref={button} aria-expanded={isOpen} aria-controls={id} onClick={toggle}>
        <span>{label}</span> <span aria-hidden="true">▾</span>
      </button>
      {/* A press on a link in it closes it. */}
      <section ref={popup} id={id} hidden={!isOpen} onClick={close}>
        {isOpen && content}
      </section>
    </div>
  );
}
