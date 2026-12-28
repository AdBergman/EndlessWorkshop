import type { MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Tab } from "@/parts/Tabs";
import { thenToCount } from "@/parts/thenToCount";
import styles from "./NothingFound.module.css";

/** A tab with a list of its own. */
export interface ListTab extends Tab {
  /** What the list holds: "District". */
  one: string;
  many: string;
}

interface NothingFoundProps {
  /** What the list holds: "improvement". */
  one: string;
  /** What was searched. Empty: only the filters hide everything. */
  question: string;
  /** The lists of the page, for what the search finds in the others. */
  tabs?: ListTab[];
  /** Takes the filters away and keeps the question. Only where something is found then. */
  onWithoutFilters?: () => void;
}

/** In place of a list without rows: why it has none, and where to go on. */
export function NothingFound({ one, question, tabs = [], onWithoutFilters }: NothingFoundProps) {
  const navigate = useNavigate();
  /** The link is gone with its list. With a key held down a browser opens another tab, and this one stays. */
  const toTab = (event: MouseEvent, { address }: ListTab) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    thenToCount(() => navigate(address));
  };
  return (
    <div className={styles.nothing}>
      <span>
        No {one}
        {question && ` matches "${question.trim()}"`}
        {onWithoutFilters && " with these filters"}.
      </span>
      {tabs
        .filter(({ found }) => found)
        .map((tab) => (
          <Link key={tab.name} to={tab.address} onClick={(event) => toTab(event, tab)}>
            {tab.found} {tab.found === 1 ? `${tab.one} does` : `${tab.many} do`}.
          </Link>
        ))}
      {onWithoutFilters && <button onClick={() => thenToCount(onWithoutFilters)}>Without filters</button>}
    </div>
  );
}
