import type { ReactNode } from "react";
import styles from "./SideBySide.module.css";

export interface Row<Choice> {
  name: ReactNode;
  cell: (choice: Choice) => ReactNode;
}

interface SideBySideProps<Choice> {
  /** What the columns are, for who cannot see it: "Difficulty". */
  label: string;
  /** "difficulty": the place of a column is "difficulty-" and the key of its choice. */
  place: string;
  columns: Choice[];
  rows: Row<Choice>[];
  /** So wide that its words can be read. On a phone it then scrolls inside its box, and the names of the rows stay. */
  isWide?: true;
}

/** What one chooses before a game, one column each. */
export function SideBySide<Choice extends { key: string; name: string }>({ label, place, columns, rows, isWide }: SideBySideProps<Choice>) {
  return (
    // A box that scrolls has to be reached by the keyboard.
    <div className={styles.box} role="region" aria-label={label} tabIndex={isWide && 0}>
      <table aria-label={label} className={isWide && styles.wide}>
        <thead>
          <tr>
            <td />
            {columns.map(({ key, name }) => (
              <th key={key} scope="col" id={`${place}-${key}`} tabIndex={-1}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, cell }, index) => (
            <tr key={index}>
              <th scope="row">{name}</th>
              {columns.map((choice) => (
                <td key={choice.key}>{cell(choice)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
