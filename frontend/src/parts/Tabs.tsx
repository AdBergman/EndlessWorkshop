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
  return (
    <nav aria-label={label} className={styles.tabs}>
      {tabs.map((tab) => (
        <Link key={tab.name} ref={keepsFocus(`${label}: ${tab.name}`)} to={tab.address} aria-current={tab.current ? "page" : undefined}>
          {tab.short ? <Shortened {...tab} /> : tab.name}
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

function Shortened({ name, short }: Pick<Tab, "name" | "short">) {
  return useMedia(phone) ? short : name;
}
