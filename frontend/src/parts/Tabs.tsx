import { useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePopup } from "@/app/usePopup";
import { keepsFocus } from "./keepsFocus";
import { phone, useMedia } from "./useMedia";
import styles from "./Tabs.module.css";

export interface Tab {
  name: string;
  address: string;
  current: boolean;
  /** How much a search finds there. Undefined while nobody searches. */
  found?: number;
}

export interface TabsProps {
  label: string;
  tabs: Tab[];
  /** For more of them than one line of a phone has room for: there they are one button, with the name of the open one. */
  isMenuOnPhone?: true;
  /** No page of the section has a button at its left: the window has room for what it is filtered by in the title line. */
  isAtEdge?: boolean;
  /** On a phone they have a line of their own, and what belongs to the page stands beside its title. */
  isUnderOnPhone?: true;
}

export function Tabs({ label, tabs, isMenuOnPhone }: TabsProps) {
  const isPhone = useMedia(phone);
  const isMenu = isPhone && isMenuOnPhone;
  const links = tabs.map((tab) => (
    <Link key={tab.name} ref={isMenu ? undefined : keepsFocus(`${label}: ${tab.name}`)} to={tab.address} aria-current={tab.current ? "page" : undefined}>
      <Name>{tab.name}</Name>
      {tab.found !== undefined && (
        <>
          {" "}
          <small>({tab.found})</small>
        </>
      )}
    </Link>
  ));
  if (isMenu) return <Menu label={label} name={tabs.find(({ current }) => current)?.name ?? label} links={links} />;
  return (
    <nav aria-label={label} className={styles.tabs}>
      {links}
    </nav>
  );
}

function Menu({ label, name, links }: { label: string; name: string; links: ReactNode }) {
  const { button, popup, isOpen, close, toggle } = usePopup();
  const id = useId();
  // The part that a press leads to has a menu of its own, and the keyboard goes on at its button.
  const keep = keepsFocus(label);
  return (
    <nav aria-label={label} className={styles.menu}>
      <button
        ref={(element) => {
          button.current = element;
          keep(element);
        }}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={toggle}
      >
        {name}
      </button>
      <section ref={popup} id={id} hidden={!isOpen} className={styles.tabs} onClick={close}>
        {links}
      </section>
    </nav>
  );
}

/** As wide as in bold, so the others do not move when it is the current one. */
const Name = ({ children }: { children: string }) => (
  <span data-words={children} className={styles.name}>
    {children}
  </span>
);
