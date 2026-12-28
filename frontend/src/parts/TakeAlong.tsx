import { CopyButton } from "./CopyButton";
import { toCsv, type CsvValue } from "./csv";
import { rowsOf } from "./rowsOf";
import { saveAs } from "./saveAs";
import { Switch } from "./Switch";
import styles from "./TakeAlong.module.css";
import { useShowsKeys } from "./useShowsKeys";

interface TakeAlongProps {
  /** Of the file, without its ending. */
  name: string;
  /** The label of the table. */
  table: string;
  /** With their titles. Without them the words are taken that stand in the table. */
  rows?: () => CsvValue[][];
  /** Beside the parts of a page there is little room. */
  isShort?: boolean;
}

/** For who makes mods or a spreadsheet: the keys, and the table as it stands now. */
export function TakeAlong({ name, table, rows = () => rowsOf(table), isShort }: TakeAlongProps) {
  const [shows, toggle] = useShowsKeys();
  return (
    <div className={isShort ? `${styles.take} ${styles.short}` : styles.take}>
      <Switch isOn={shows} onToggle={toggle}>
        Show keys
      </Switch>
      <CopyButton text={() => withTabs(rows())}>
        Copy <span className={styles.more}>the table</span>
      </CopyButton>
      <button className="link" onClick={() => saveAs(`${name}.csv`, toCsv(rows()))}>
        <span className={styles.more}>Save as</span> CSV
      </button>
    </div>
  );
}

/** Cells with a tab between them, as every spreadsheet takes them. */
const withTabs = (rows: CsvValue[][]) => rows.map((row) => row.map((cell) => `${cell ?? ""}`.replace(/\s+/g, " ")).join("\t")).join("\n");
