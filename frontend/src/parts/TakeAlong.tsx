import type { ReactNode } from "react";
import { CopyButton } from "./CopyButton";
import { toCsv, type CsvValue } from "./csv";
import { rowsOf } from "./rowsOf";
import { saveAs } from "./saveAs";
import { Switch } from "./Switch";
import styles from "./TakeAlong.module.css";
import { useShowsKeys } from "./useShowsKeys";

interface TakeAlongProps {
  /** Of the file, without its ending. */
  name?: string;
  /** The label of the table. */
  table: string;
  /** With their titles. Without them the words are taken that stand in the table. */
  rows?: () => CsvValue[][];
  /** In place of the button for the file: that of a page whose files have a form of their own. */
  saving?: ReactNode;
  /** Its rows are nothing of the game, such as the empires of a match, so there are no keys to show or to take along. */
  withoutKeys?: true;
}

/** For who makes mods or a spreadsheet: the keys, and the table as it stands now. */
export function TakeAlong({ name, table, withoutKeys, saving, ...props }: TakeAlongProps) {
  const [shows, toggle] = useShowsKeys();
  const { rows = () => (withoutKeys ? rowsOf(table).map(([, ...cells]) => cells) : rowsOf(table)) } = props;
  return (
    <div className={styles.take}>
      {!withoutKeys && (
        <Switch isOn={shows} onToggle={toggle}>
          Show keys
        </Switch>
      )}
      <CopyButton text={() => withTabs(rows())}>Copy the table</CopyButton>
      {saving ?? (
        <button className="link" onClick={() => saveAs(`${name}.csv`, toCsv(rows()))}>
          Save as CSV
        </button>
      )}
    </div>
  );
}

/** Cells with a tab between them, as every spreadsheet takes them. */
const withTabs = (rows: CsvValue[][]) => rows.map((row) => row.map((cell) => `${cell ?? ""}`.replace(/\s+/g, " ")).join("\t")).join("\n");
