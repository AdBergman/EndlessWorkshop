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
}

/** For who makes mods or a spreadsheet: the keys, and the table as it stands now. Its words are shorter where the line has little room. */
export function TakeAlong({ name, table, rows = () => rowsOf(table), saving }: TakeAlongProps) {
  const [shows, toggle] = useShowsKeys();
  return (
    <div className={styles.take}>
      <Switch isOn={shows} onToggle={toggle}>
        Show keys
      </Switch>
      <CopyButton text={() => withTabs(rows())}>
        Copy <span className={styles.more}>the table</span>
      </CopyButton>
      {saving ?? <SaveButton onSave={() => saveAs(`${name}.csv`, toCsv(rows()))} />}
    </div>
  );
}

export const SaveButton = ({ onSave }: { onSave: () => void }) => (
  <button className="link" onClick={onSave}>
    <span className={styles.more}>Save as</span> CSV
  </button>
);

/** Cells with a tab between them, as every spreadsheet takes them. */
const withTabs = (rows: CsvValue[][]) => rows.map((row) => row.map((cell) => `${cell ?? ""}`.replace(/\s+/g, " ")).join("\t")).join("\n");
