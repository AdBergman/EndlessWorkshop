import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import { FactionDot } from "@/game/FactionDot";
import type { Named } from "@/game/named";
import { countPlace, thenToCount } from "@/parts/thenToCount";
import { SearchBox, Toolbar } from "@/parts/Toolbar";
import styles from "./SearchedList.module.css";

interface SearchedListProps {
  /** What is listed: "treaties". */
  of: string;
  label: string;
  example: string;
  /** The name in the address of another filter than the words that are typed. Reset takes it out too. */
  filter?: string;
  /** "2 of 22 treaties", as soon as that is known. */
  count: (question: string) => string | undefined;
  children: (question: string, onReset: () => void) => ReactNode;
}

/** A list with a box above it that searches all that its table says. */
export function SearchedList({ of, label, example, filter, count, children }: SearchedListProps) {
  const { params, adjust } = useAddress();
  const question = params.get("q") ?? "";
  const reset = () => adjust({ q: null, ...(filter && { [filter]: null }) });
  return (
    <div className={styles.list}>
      <Toolbar>
        <SearchBox label={label} example={example} value={question} onChange={(typed) => adjust({ q: typed })} />
        <button className={`quiet ${styles.reset}`} onClick={reset}>
          Reset
        </button>
        <small {...countPlace} className={styles.count} aria-live="polite">
          {count(question)}
        </small>
      </Toolbar>
      <Answer of={of}>{children(question, reset)}</Answer>
    </div>
  );
}

/** What holds for every row, once above the table. */
export function ListNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

/** What is so for the faction of the reader. */
export function ForMyFaction({ faction, children }: { faction: Named; children: ReactNode }) {
  return (
    <p className={styles.mine}>
      <FactionDot faction={faction} /> <strong>{faction.name}</strong>: {children}
    </p>
  );
}

export function NothingSays({ question, onReset }: { question: string; onReset: () => void }) {
  return (
    <p className={styles.nothing}>
      Nothing found for “{question.trim()}”. <button onClick={() => thenToCount(onReset)}>Reset</button>
    </p>
  );
}
