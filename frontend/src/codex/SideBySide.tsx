import type { ReactNode } from "react";
import { phone, useMedia } from "@/parts/useMedia";
import styles from "./SideBySide.module.css";

export interface Row<Choice> {
  name: ReactNode;
  cell: (choice: Choice) => ReactNode;
}

interface SideBySideProps<Choice> {
  /** What the columns are, for who cannot see it: "Difficulties". */
  label: string;
  /** "difficulty": the place of a column is "difficulty-" and the key of its choice. */
  place: string;
  columns: Choice[];
  rows: Row<Choice>[];
  /** What the game says of a choice. A phone then has the choices under each other, and the rest of each opens with a press. */
  says?: Row<Choice>;
}

/** What one chooses before a game, one column each. */
export function SideBySide<Choice extends { key: string; name: string }>({ label, place, columns, rows, says }: SideBySideProps<Choice>) {
  const onPhone = useMedia(phone);
  if (onPhone && says) return <UnderEachOther place={place} columns={columns} rows={rows} says={says} />;

  const cells = ({ cell }: Row<Choice>) => columns.map((choice) => <td key={choice.key}>{cell(choice)}</td>);
  return (
    <table aria-label={label} className={`${styles.table} ${says ? styles.wide : ""}`}>
      <thead>
        <tr>
          {!onPhone && <td />}
          {columns.map(({ key, name }) => (
            <th key={key} scope="col" id={`${place}-${key}`} tabIndex={-1}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      {[...(says ? [says] : []), ...rows].map((row, index) => (
        <tbody key={index}>
          {/* There the name has a line of its own, or the numbers would have no room. */}
          {onPhone && (
            <tr>
              <th scope="rowgroup" colSpan={columns.length}>
                {row.name}
              </th>
            </tr>
          )}
          <tr>
            {!onPhone && <th scope="row">{row.name}</th>}
            {cells(row)}
          </tr>
        </tbody>
      ))}
    </table>
  );
}

type UnderEachOtherProps<Choice> = Required<Omit<SideBySideProps<Choice>, "label">>;

function UnderEachOther<Choice extends { key: string; name: string }>({ place, columns, rows, says }: UnderEachOtherProps<Choice>) {
  return columns.map((choice) => (
    <details key={choice.key} className={styles.choice}>
      <summary>
        <h3 id={`${place}-${choice.key}`} tabIndex={-1}>
          {choice.name}
        </h3>
        <span>{says.cell(choice)}</span>
      </summary>
      <dl>
        {rows.map(({ name, cell }, index) => (
          <div key={index}>
            <dt>{name}</dt>
            <dd>{cell(choice)}</dd>
          </div>
        ))}
      </dl>
    </details>
  ));
}
