import type { ReactNode } from "react";
import styles from "./rows.module.css";

export interface Row {
  title: ReactNode;
  /** A smaller word under the title. */
  note?: ReactNode;
  /** A place that other pages lead to: "population". */
  id?: string;
  content: ReactNode;
}

/** Names at the left, and what is said about them at the right. */
export function Rows({ rows, id }: { rows: Row[]; id?: string }) {
  return (
    <dl id={id} tabIndex={id ? -1 : undefined} className={styles.rows}>
      {rows.map(({ title, note, id, content }, index) => (
        <div key={index}>
          <dt id={id} tabIndex={id ? -1 : undefined}>
            {title} {note && <small>{note}</small>}
          </dt>
          <dd>{content}</dd>
        </div>
      ))}
    </dl>
  );
}
