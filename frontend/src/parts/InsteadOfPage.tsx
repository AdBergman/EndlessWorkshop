import type { ReactNode } from "react";
import { TitleLine } from "./TitleLine";
import styles from "./InsteadOfPage.module.css";

interface InsteadOfPageProps {
  /** What is the matter, in a few words. */
  title: string;
  /** It happened after the reader came: it is said aloud. */
  isAlert?: true;
  /** One way on. */
  children: ReactNode;
}

/** Stands where a page cannot be shown. */
export function InsteadOfPage({ title, isAlert, children }: InsteadOfPageProps) {
  return (
    <main className="page">
      <div role={isAlert && "alert"}>
        <TitleLine isLarge title={title} />
        <div className={styles.wayOn}>{children}</div>
      </div>
    </main>
  );
}
