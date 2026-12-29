import type { MouseEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAddress } from "@/app/useAddress";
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
  /** What was searched. Empty: only the filters hide everything. */
  question: string;
  /** Only this was searched: "Traits". */
  list?: string;
  /** The lists of the page, for what the search finds in the others. */
  tabs?: ListTab[];
  /** Takes the filters away and keeps the question. Only where something is found then. */
  onWithoutFilters?: () => void;
  /** Where the question is not only "q" in the address. */
  onClear?: () => void;
  /** Another way on. */
  children?: ReactNode;
}

/** In place of a list without rows, everywhere on the site: that it has none, and where to go on. */
export function NothingFound({ question, list, tabs = [], onWithoutFilters, onClear, children }: NothingFoundProps) {
  const navigate = useNavigate();
  const { filterBy } = useAddress();
  /** The link is gone with its list. With a key held down a browser opens another tab, and this one stays. */
  const toTab = (event: MouseEvent, { address }: ListTab) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    thenToCount(() => navigate(address));
  };
  return (
    <div className={styles.nothing}>
      <span>
        Nothing found{question && ` for “${question.trim()}”`}
        {list && ` in ${list}`}
        {onWithoutFilters && " with these filters"}.
      </span>
      {tabs
        .filter(({ found }) => found)
        .map((tab) => (
          <Link key={tab.name} to={tab.address} onClick={(event) => toTab(event, tab)}>
            {tab.found} {tab.found === 1 ? `${tab.one} matches` : `${tab.many} match`}
          </Link>
        ))}
      {question && <button onClick={() => thenToCount(onClear ?? (() => filterBy({ q: null })))}>Clear the search</button>}
      {onWithoutFilters && <button onClick={() => thenToCount(onWithoutFilters)}>Without filters</button>}
      {children}
    </div>
  );
}
