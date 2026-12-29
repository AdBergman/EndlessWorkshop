import type { ReactNode } from "react";
import { DataTable, type RowGroup } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./QuestTable.module.css";

/** A quest, an event or a story. */
export interface NameRow {
  key: string;
  /** The link to it, with `data-opens`. */
  name: ReactNode;
  /** Under its name, each on a line of its own. */
  says?: ReactNode[];
  what: ReactNode;
}

interface QuestTableProps {
  /** What a row is: "Quest". */
  one: string;
  /** Over what stands beside the names. */
  what: string;
  rows?: NameRow[];
  /** The same in groups. */
  groups?: RowGroup<NameRow>[];
  empty?: ReactNode;
}

/** Names, and beside each all that has to be known to choose. A press anywhere on a row opens its page. */
export const QuestTable = ({ one, what, groups, rows = groups?.flatMap((group) => group.rows) ?? [], empty }: QuestTableProps) => (
  <DataTable
    label={`${one}s`}
    // The title of the page says already what a row is.
    hideTitles={useMedia(phone) || undefined}
    columns={[
      {
        id: "name",
        title: one,
        className: styles.name,
        cell: ({ name, says = [] }) => (
          <>
            {name}
            {says.map((words, index) => words && <small key={index}>{words}</small>)}
          </>
        ),
      },
      { id: "what", title: what, place: "text", className: styles.what, cell: (row) => row.what },
    ]}
    rows={rows}
    groups={groups}
    rowKey={({ key }) => key}
    hasKeys
    empty={empty}
  />
);
