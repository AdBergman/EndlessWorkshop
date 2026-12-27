import { Link } from "react-router-dom";
import styles from "./Tabs.module.css";

export interface Tab {
  name: string;
  address: string;
  current: boolean;
  /** Marks the odd one out: a tab with something other than the table of its neighbours. */
  special?: boolean;
}

export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link
          key={tab.name}
          to={tab.address}
          className={tab.special ? styles.special : undefined}
          aria-current={tab.current ? "page" : undefined}
        >
          {tab.name}
        </Link>
      ))}
    </nav>
  );
}
