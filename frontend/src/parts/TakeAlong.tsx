import { CopyButton } from "./CopyButton";
import { toCsv, type CsvValue } from "./csv";
import { rowsOf } from "./rowsOf";
import { saveAs } from "./saveAs";
import styles from "./TakeAlong.module.css";
import { useShowsKeys } from "./useShowsKeys";

interface TakeAlongProps {
  /** Of the file, without its ending. */
  name: string;
  /** The label of the table. */
  table: string;
  /** With their titles. Without them the words are taken that stand in the table. */
  rows?: () => CsvValue[][];
}

/** For who makes mods or a spreadsheet: the keys, and the table as it stands now. */
export function TakeAlong({ name, table, rows = () => rowsOf(table) }: TakeAlongProps) {
  const [shows, toggle] = useShowsKeys();
  return (
    <div className={styles.take}>
      <button role="switch" aria-checked={shows} className={styles.switch} onClick={toggle}>
        Show keys
      </button>
      <CopyButton text={() => withTabs(rows())}>Copy the table</CopyButton>
      <button className="link" onClick={() => saveAs(`${name}.csv`, toCsv(rows()))}>
        Save as CSV
      </button>
    </div>
  );
}

/** Cells with a tab between them, as every spreadsheet takes them. */
const withTabs = (rows: CsvValue[][]) => rows.map((row) => row.map((cell) => `${cell ?? ""}`.replace(/\s+/g, " ")).join("\t")).join("\n");
