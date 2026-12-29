import { Link } from "react-router-dom";
import { keepsFocus } from "./keepsFocus";
import { phone, useMedia } from "./useMedia";
import styles from "./Tabs.module.css";

export interface Tab {
  name: string;
  /** What a phone says instead, where not all of them have room in one line. */
  short?: string;
  address: string;
  current: boolean;
  /** How much a search finds there. Undefined while nobody searches. */
  found?: number;
}

export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  const isPhone = useMedia(phone);
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link key={tab.name} ref={keepsFocus(`${label}: ${tab.name}`)} to={tab.address} aria-current={tab.current ? "page" : undefined}>
          <Name>{(isPhone && tab.short) || tab.name}</Name>
          {tab.found !== undefined && (
            <>
              {" "}
              <small>({tab.found})</small>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}

/** As wide as in bold, so the others do not move when it is the current one. */
const Name = ({ children }: { children: string }) => (
  <span data-words={children} className={styles.name}>
    {children}
  </span>
);
