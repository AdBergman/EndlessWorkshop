import { Link } from "react-router-dom";
import styles from "./Tabs.module.css";

export interface Tab {
  name: string;
  address: string;
  current: boolean;
  /** How much a search finds there. Undefined while nobody searches. */
  found?: number;
}

export function Tabs({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link key={tab.name} to={tab.address} aria-current={tab.current ? "page" : undefined}>
          {tab.name}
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
