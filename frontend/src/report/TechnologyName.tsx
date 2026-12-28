import type { ReactNode } from "react";
import { NameAndDot } from "@/game/NameAndDot";
import type { Entry } from "./researched";
import styles from "./ReportPage.module.css";

/** What both tables of technologies are given. */
export interface TableProps {
  question: string;
  openKey?: string;
  /** The details of the open row. */
  opened: ReactNode;
  /** Whether we know today's technologies. */
  isKnown: boolean;
  onOpen: (key: string) => void;
}

/** The heading of those that cannot be opened. */
export const notToday = "Not in today's game";

interface NameProps {
  of: Pick<Entry, "title" | "technology">;
  /** Those in the row. Whoever plays in another language knows it by the name in the report. */
  saidBy: Entry[];
  onOpen: (key: string) => void;
}

export function TechnologyName({ of: { title, technology }, saidBy, onOpen }: NameProps) {
  // Not the version of one faction in a row where others had theirs.
  const isOfOne = new Set(saidBy.map((one) => one.technology?.onlyFor.map(({ key }) => key).join())).size === 1;
  const inReport = [...new Set(saidBy.flatMap(({ name }) => (name && name !== title ? [name] : [])))];
  return (
    <>
      {technology ? <NameAndDot thing={technology} dot={isOfOne} onOpen={({ key }) => onOpen(key)} /> : <span className={styles.name}>{title}</span>}
      {inReport.length > 0 && <small className="muted">In the report: {inReport.join(", ")}</small>}
    </>
  );
}
